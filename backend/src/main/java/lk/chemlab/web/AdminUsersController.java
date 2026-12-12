package lk.chemlab.web;

import lk.chemlab.service.UserService;
import org.springframework.web.bind.annotation.*;

/** How many people use the app: total named users, new and active in the last 7 days, and the latest 50 names. */
@RestController
@RequestMapping("/api/admin/users")
public class AdminUsersController {
    private final UserService users;
    private final AdminAuth auth;

    public AdminUsersController(UserService users, AdminAuth auth) { this.users = users; this.auth = auth; }

    @GetMapping("/stats")
    public UserService.Stats stats(@RequestHeader(value = "X-Admin-Token", required = false) String token) {
        auth.check(token);
        return users.stats();
    }
}
