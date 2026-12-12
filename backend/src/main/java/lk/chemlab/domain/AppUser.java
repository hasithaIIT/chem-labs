package lk.chemlab.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/**
 * A student. Each install is identified by an anonymous device id; the student gives only a name,
 * which is used to greet them and to count how many people use the app. No other personal details are kept.
 */
@Entity
@Table(name = "app_user")
public class AppUser {
    @Id
    private UUID id = UUID.randomUUID();
    @Column(nullable = false, unique = true, length = 64)
    private String deviceId;
    private String email;
    @Column(length = 40)
    private String name;
    @Column(nullable = false)
    private Instant createdAt = Instant.now();
    private Instant lastSeenAt;

    protected AppUser() {}
    public AppUser(String deviceId) { this.deviceId = deviceId; }

    public UUID getId() { return id; }
    public String getDeviceId() { return deviceId; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public Instant getCreatedAt() { return createdAt; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Instant getLastSeenAt() { return lastSeenAt; }
    public void setLastSeenAt(Instant lastSeenAt) { this.lastSeenAt = lastSeenAt; }
}
