package lk.chemlab.service;

import lk.chemlab.domain.AppUser;
import lk.chemlab.domain.Repositories;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserService {
    private final Repositories.Users users;

    public UserService(Repositories.Users users) { this.users = users; }

    /** Find the user for this install, creating one on first contact. */
    @Transactional
    public AppUser forDevice(String deviceId) {
        if (deviceId == null || !deviceId.matches("[A-Za-z0-9-]{8,64}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missing or invalid X-Device-Id");
        }
        return users.findByDeviceId(deviceId).orElseGet(() -> users.save(new AppUser(deviceId)));
    }

    /**
     * The student signs in with a name only. Called when they enter it and each time the app opens,
     * so the last-seen time shows how many people are using the app now.
     */
    @Transactional
    public AppUser signIn(String deviceId, String name) {
        AppUser u = forDevice(deviceId);
        u.setName(clean(name));
        u.setLastSeenAt(Instant.now());
        return users.save(u);
    }

    /** Trim, collapse spaces, and refuse anything that is not a plausible name. */
    static String clean(String name) {
        String n = name == null ? "" : name.strip().replaceAll("\\s+", " ");
        if (n.length() < 2 || n.length() > 40 || !n.matches("[\\p{L}\\p{M}][\\p{L}\\p{M} .'-]*")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a name of 2 to 40 letters");
        }
        return n;
    }

    public record Stats(long users, long newLast7Days, long activeLast7Days, List<Recent> recent) {}
    public record Recent(String name, Instant firstSeen, Instant lastSeen) {}

    public Stats stats() {
        Instant week = Instant.now().minus(Duration.ofDays(7));
        return new Stats(users.countByNameIsNotNull(), users.countByNameIsNotNullAndCreatedAtAfter(week),
                users.countByNameIsNotNullAndLastSeenAtAfter(week),
                users.findTop50ByNameIsNotNullOrderByCreatedAtDesc().stream().map((u) -> new Recent(u.getName(), u.getCreatedAt(), u.getLastSeenAt())).toList());
    }
}
