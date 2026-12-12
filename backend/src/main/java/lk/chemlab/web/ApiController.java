package lk.chemlab.web;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import lk.chemlab.config.AppProperties;
import lk.chemlab.domain.Feedback;
import lk.chemlab.domain.LabResult;
import lk.chemlab.domain.Repositories;
import lk.chemlab.service.EntitlementService;
import lk.chemlab.service.FeedbackService;
import lk.chemlab.service.PayHereService;
import lk.chemlab.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/** Endpoints the app calls. Each request carries the install's X-Device-Id. */
@RestController
@RequestMapping("/api")
public class ApiController {
    /** Chemistry practicals p01 to p45; Technology and Ordinary Level practicals et01, bst01, ol01 and so on; rooms room-et, room-bst and room-ol. */
    private static final String LAB_ID = "p(0[1-9]|[1-3][0-9]|4[0-5])|(et|bst|ol)(0[1-9]|[1-9][0-9])|room-(et|bst|ol)";

    public record ResultIn(@NotBlank @Pattern(regexp = LAB_ID) String labId, @Pattern(regexp = "practice|exam") String mode,
                           @Min(0) @Max(100) int calcScore, @Min(1) @Max(100) int calcOutOf,
                           @Size(max = 200) List<Map<String, Object>> techniqueMistakes, Object readings, Instant finishedAt) {}
    public record FeedbackIn(@NotBlank @Pattern(regexp = "bug|improvement|content|new-lab") String kind,
                             @Pattern(regexp = LAB_ID) String labId, @NotBlank @Size(min = 4, max = 120) String title,
                             @NotBlank @Size(min = 10, max = 4000) String details, @Size(max = 200) @Email String contact,
                             @Size(max = 20) String appVersion) {}
    public record CheckoutIn(@NotBlank String plan, @NotBlank @Size(max = 50) String firstName, @NotBlank @Size(max = 50) String lastName,
                             @NotBlank @Email String email, @NotBlank @Pattern(regexp = "\\+?[0-9 ]{9,15}") String phone,
                             @NotBlank @Size(max = 120) String address, @NotBlank @Size(max = 50) String city) {}

    private final UserService users;
    private final EntitlementService entitlements;
    private final FeedbackService feedback;
    private final PayHereService payhere;
    private final Repositories.Results results;
    private final ObjectMapper json;
    private final AppProperties props;

    public ApiController(UserService users, EntitlementService entitlements, FeedbackService feedback, PayHereService payhere,
                         Repositories.Results results, ObjectMapper json, AppProperties props) {
        this.users = users; this.entitlements = entitlements; this.feedback = feedback; this.payhere = payhere; this.results = results; this.json = json; this.props = props;
    }

    /** Public app settings, read by the app on start. */
    @GetMapping("/config")
    public Map<String, Object> config() {
        return Map.of("subscriptionsEnabled", props.subscriptionsEnabled());
    }

    public record SignInIn(@NotBlank @Size(min = 2, max = 40) String name) {}

    /** Name-only sign-in: records the name for this device and marks it as seen today. */
    @PostMapping("/me/sign-in")
    public Map<String, Object> signIn(@RequestHeader("X-Device-Id") String device, @Valid @RequestBody SignInIn in) {
        var u = users.signIn(device, in.name());
        return Map.of("name", u.getName());
    }

    @GetMapping("/me/entitlements")
    public EntitlementService.Entitlements me(@RequestHeader("X-Device-Id") String device) {
        return entitlements.of(users.forDevice(device));
    }

    @PostMapping("/results")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> result(@RequestHeader("X-Device-Id") String device, @Valid @RequestBody ResultIn in) throws JsonProcessingException {
        var detail = json.writeValueAsString(Map.of("mistakes", in.techniqueMistakes() == null ? List.of() : in.techniqueMistakes(),
                "readings", in.readings() == null ? Map.of() : in.readings()));
        var r = results.save(new LabResult(users.forDevice(device), in.labId(), in.mode() == null ? "practice" : in.mode(), in.calcScore(), in.calcOutOf(),
                in.techniqueMistakes() == null ? 0 : in.techniqueMistakes().size(), detail, in.finishedAt()));
        return Map.of("id", r.getId());
    }

    @PostMapping("/feedback")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> feedback(@RequestHeader("X-Device-Id") String device, @Valid @RequestBody FeedbackIn in) {
        var kind = Feedback.Kind.valueOf(in.kind().toUpperCase().replace('-', '_'));
        var f = feedback.submit(users.forDevice(device), kind, in.labId(), in.title(), in.details(),
                in.contact() == null || in.contact().isBlank() ? null : in.contact(), in.appVersion());
        return Map.of("id", f.getId(), "status", f.getStatus());
    }

    @PostMapping("/checkout/payhere")
    public PayHereService.CheckoutForm checkout(@RequestHeader("X-Device-Id") String device, @Valid @RequestBody CheckoutIn in) {
        if (!props.subscriptionsEnabled()) throw new org.springframework.web.server.ResponseStatusException(HttpStatus.CONFLICT, "Subscriptions are not enabled yet");
        return payhere.startCheckout(users.forDevice(device), in.plan(),
                new PayHereService.Customer(in.firstName(), in.lastName(), in.email(), in.phone(), in.address(), in.city()));
    }
}
