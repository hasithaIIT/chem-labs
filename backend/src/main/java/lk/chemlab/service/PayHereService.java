package lk.chemlab.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import lk.chemlab.config.AppProperties;
import lk.chemlab.domain.AppUser;
import lk.chemlab.domain.Repositories;
import lk.chemlab.domain.Subscription;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * PayHere Recurring API: builds the signed checkout form and verifies the server-to-server notification.
 * Hash and md5sig formulas follow PayHere's Recurring API documentation.
 */
@Service
public class PayHereService {
    private static final Logger log = LoggerFactory.getLogger(PayHereService.class);
    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");

    public record Customer(String firstName, String lastName, String email, String phone, String address, String city) {}
    public record CheckoutForm(String action, Map<String, String> fields) {}

    private final AppProperties props;
    private final Repositories.Subscriptions subs;

    public PayHereService(AppProperties props, Repositories.Subscriptions subs) { this.props = props; this.subs = subs; }

    static String md5Upper(String s) {
        try {
            return HexFormat.of().withUpperCase().formatHex(MessageDigest.getInstance("MD5").digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    static String amount(BigDecimal a) { return a.setScale(2, RoundingMode.HALF_UP).toPlainString(); }

    /** UPPER(MD5(merchant_id + order_id + amount + currency + UPPER(MD5(merchant_secret)))) */
    public String checkoutHash(String orderId, BigDecimal amount, String currency) {
        var p = props.payhere();
        return md5Upper(p.merchantId() + orderId + amount(amount) + currency + md5Upper(p.merchantSecret()));
    }

    /** UPPER(MD5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + UPPER(MD5(merchant_secret)))) */
    public boolean validSignature(Map<String, String> n) {
        var p = props.payhere();
        String expected = md5Upper(p.merchantId() + n.get("order_id") + n.get("payhere_amount") + n.get("payhere_currency")
                + n.get("status_code") + md5Upper(p.merchantSecret()));
        return p.merchantId().equals(n.get("merchant_id")) && MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8), String.valueOf(n.get("md5sig")).getBytes(StandardCharsets.UTF_8));
    }

    @Transactional
    public CheckoutForm startCheckout(AppUser user, String planId, Customer c) {
        AppProperties.Plan plan = props.plans().get(planId);
        if (plan == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown plan");
        String orderId = "CL-" + UUID.randomUUID().toString().substring(0, 18);
        subs.save(new Subscription(user, planId, Subscription.Source.PAYHERE, orderId));
        var p = props.payhere();
        Map<String, String> f = new LinkedHashMap<>();
        f.put("merchant_id", p.merchantId());
        f.put("return_url", p.returnUrl());
        f.put("cancel_url", p.cancelUrl());
        f.put("notify_url", p.notifyUrl());
        f.put("first_name", c.firstName());
        f.put("last_name", c.lastName());
        f.put("email", c.email());
        f.put("phone", c.phone());
        f.put("address", c.address());
        f.put("city", c.city());
        f.put("country", "Sri Lanka");
        f.put("order_id", orderId);
        f.put("items", "SL Science Lab " + plan.name());
        f.put("currency", plan.currency());
        f.put("amount", amount(plan.amount()));
        f.put("recurrence", plan.recurrence());
        f.put("duration", plan.duration());
        f.put("custom_1", user.getId().toString());
        f.put("hash", checkoutHash(orderId, plan.amount(), plan.currency()));
        return new CheckoutForm(p.checkoutUrl(), f);
    }

    /** Apply a verified notification. Unverified ones are ignored (and logged), never trusted. */
    @Transactional
    public void handleNotify(Map<String, String> n) {
        if (!validSignature(n)) { log.warn("PayHere notify with bad signature for order {}", n.get("order_id")); return; }
        Subscription s = subs.findByOrderId(n.get("order_id")).orElse(null);
        if (s == null) { log.warn("PayHere notify for unknown order {}", n.get("order_id")); return; }
        if (n.get("subscription_id") != null) s.setExternalSubscriptionId(n.get("subscription_id"));
        String type = n.getOrDefault("message_type", "");
        int status = parseInt(n.get("status_code"));
        switch (type) {
            case "AUTHORIZATION_SUCCESS", "RECURRING_INSTALLMENT_SUCCESS" -> {
                s.setStatus(Subscription.Status.ACTIVE);
                s.setExpiresAt(nextExpiry(n.get("item_rec_date_next"), s));
            }
            case "AUTHORIZATION_FAILED" -> s.setStatus(Subscription.Status.FAILED);
            case "RECURRING_STOPPED" -> s.setStatus(Subscription.Status.CANCELLED); // keeps access until expiresAt
            case "RECURRING_COMPLETE" -> s.setStatus(Subscription.Status.EXPIRED);
            case "RECURRING_INSTALLMENT_FAILED" -> log.info("Instalment failed for {}; access continues until {}", s.getOrderId(), s.getExpiresAt());
            default -> { if (status == 2) { s.setStatus(Subscription.Status.ACTIVE); s.setExpiresAt(nextExpiry(null, s)); } }
        }
    }

    private Instant nextExpiry(String nextDate, Subscription s) {
        // Access lasts until the next charge date, plus a day of grace for the charge to clear.
        if (nextDate != null && nextDate.matches("\\d{4}-\\d{2}-\\d{2}")) {
            return LocalDate.parse(nextDate).plusDays(1).atStartOfDay(COLOMBO).toInstant();
        }
        int months = props.plans().get(s.getPlan()).months();
        return Instant.now().plus(months * 31L, ChronoUnit.DAYS);
    }

    private static int parseInt(String s) { try { return Integer.parseInt(s); } catch (Exception e) { return Integer.MIN_VALUE; } }
}
