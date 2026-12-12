package lk.chemlab.domain;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public final class Repositories {
    private Repositories() {}

    public interface Users extends JpaRepository<AppUser, UUID> {
        Optional<AppUser> findByDeviceId(String deviceId);
        long countByNameIsNotNull();
        long countByNameIsNotNullAndCreatedAtAfter(Instant after);
        long countByNameIsNotNullAndLastSeenAtAfter(Instant after);
        List<AppUser> findTop50ByNameIsNotNullOrderByCreatedAtDesc();
    }
    public interface Subscriptions extends JpaRepository<Subscription, UUID> {
        List<Subscription> findByUserOrderByCreatedAtDesc(AppUser user);
        Optional<Subscription> findByOrderId(String orderId);
        Optional<Subscription> findFirstByUserAndSourceOrderByCreatedAtDesc(AppUser user, Subscription.Source source);
    }
    public interface Results extends JpaRepository<LabResult, UUID> {}
    public interface Feedbacks extends JpaRepository<Feedback, UUID> {
        List<Feedback> findByStatusOrderByCreatedAtAsc(Feedback.Status status);
        long countByUserAndCreatedAtAfter(AppUser user, Instant after);
    }
}
