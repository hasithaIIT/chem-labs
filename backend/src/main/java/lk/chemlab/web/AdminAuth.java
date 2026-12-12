package lk.chemlab.web;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import lk.chemlab.config.AppProperties;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Checks the admin token (X-Admin-Token) for every admin endpoint. */
@Component
public class AdminAuth {
    private final AppProperties props;

    public AdminAuth(AppProperties props) { this.props = props; }

    public void check(String token) {
        String expected = props.adminToken();
        if (expected == null || expected.length() < 24 || token == null
                || !MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
    }
}
