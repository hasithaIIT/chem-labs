package lk.chemlab;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ApiTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    static String md5(String s) throws Exception {
        return String.format("%032X", new BigInteger(1, MessageDigest.getInstance("MD5").digest(s.getBytes(StandardCharsets.UTF_8))));
    }

    @Test
    void configExposesTheSubscriptionSwitch() throws Exception {
        mvc.perform(get("/api/config")).andExpect(status().isOk()).andExpect(jsonPath("$.subscriptionsEnabled").value(true));
    }

    @Test
    void newDeviceHasNoSubscription() throws Exception {
        mvc.perform(get("/api/me/entitlements").header("X-Device-Id", "device-aaaa-0001"))
           .andExpect(status().isOk()).andExpect(jsonPath("$.active").value(false));
        mvc.perform(get("/api/me/entitlements").header("X-Device-Id", "x")).andExpect(status().isBadRequest());
    }

    @Test
    void payhereCheckoutIsSignedAndNotifyActivatesSubscription() throws Exception {
        String dev = "device-bbbb-0002";
        String body = """
            {"plan":"monthly","firstName":"Nimal","lastName":"Perera","email":"nimal@example.com","phone":"0771234567","address":"1 Galle Rd","city":"Colombo"}""";
        JsonNode form = json.readTree(mvc.perform(post("/api/checkout/payhere").header("X-Device-Id", dev).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        JsonNode f = form.get("fields");
        String order = f.get("order_id").asText();
        assertThat(form.get("action").asText()).isEqualTo("https://sandbox.payhere.lk/pay/checkout");
        assertThat(f.get("amount").asText()).isEqualTo("500.00");
        assertThat(f.get("recurrence").asText()).isEqualTo("1 Month");
        // Independent computation of PayHere's documented hash.
        assertThat(f.get("hash").asText()).isEqualTo(md5("1211149" + order + "500.00" + "LKR" + md5("secret-xyz")));

        // A forged notification is ignored.
        mvc.perform(post("/api/webhooks/payhere").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("merchant_id", "1211149").param("order_id", order).param("payhere_amount", "500.00").param("payhere_currency", "LKR")
                .param("status_code", "2").param("md5sig", "BAD").param("message_type", "AUTHORIZATION_SUCCESS")).andExpect(status().isOk());
        mvc.perform(get("/api/me/entitlements").header("X-Device-Id", dev)).andExpect(jsonPath("$.active").value(false));

        String sig = md5("1211149" + order + "500.00" + "LKR" + "2" + md5("secret-xyz"));
        mvc.perform(post("/api/webhooks/payhere").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .param("merchant_id", "1211149").param("order_id", order).param("payhere_amount", "500.00").param("payhere_currency", "LKR")
                .param("status_code", "2").param("md5sig", sig).param("message_type", "AUTHORIZATION_SUCCESS")
                .param("subscription_id", "420075032251").param("item_rec_date_next", "2099-01-08")).andExpect(status().isOk());
        mvc.perform(get("/api/me/entitlements").header("X-Device-Id", dev))
           .andExpect(jsonPath("$.active").value(true)).andExpect(jsonPath("$.plan").value("monthly"));
    }

    @Test
    void storePurchaseViaRevenueCatUnlocks() throws Exception {
        String dev = "device-cccc-0003";
        String event = """
            {"event":{"type":"INITIAL_PURCHASE","app_user_id":"%s","product_id":"chemlab_monthly","store":"PLAY_STORE","original_transaction_id":"GPA.1","expiration_at_ms":4102444800000}}""".formatted(dev);
        mvc.perform(post("/api/webhooks/revenuecat").contentType(MediaType.APPLICATION_JSON).content(event)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/webhooks/revenuecat").header("Authorization", "Bearer rc-test").contentType(MediaType.APPLICATION_JSON).content(event)).andExpect(status().isOk());
        mvc.perform(get("/api/me/entitlements").header("X-Device-Id", dev)).andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void feedbackIsValidatedRateLimitedAndReviewable() throws Exception {
        String dev = "device-dddd-0004";
        mvc.perform(post("/api/feedback").header("X-Device-Id", dev).contentType(MediaType.APPLICATION_JSON)
                .content("{\"kind\":\"improvement\",\"title\":\"x\",\"details\":\"short\"}")).andExpect(status().isBadRequest());
        String ok = "{\"kind\":\"improvement\",\"labId\":\"p19\",\"title\":\"Zoom the burette\",\"details\":\"Let me pinch to zoom on the scale\",\"appVersion\":\"0.1.0\"}";
        for (int i = 0; i < 3; i++) mvc.perform(post("/api/feedback").header("X-Device-Id", dev).contentType(MediaType.APPLICATION_JSON).content(ok)).andExpect(status().isCreated());
        mvc.perform(post("/api/feedback").header("X-Device-Id", dev).contentType(MediaType.APPLICATION_JSON).content(ok)).andExpect(status().isTooManyRequests());

        mvc.perform(get("/api/admin/feedback")).andExpect(status().isUnauthorized());
        String token = "test-admin-token-0123456789abcdef";
        String digest = mvc.perform(get("/api/admin/feedback/digest").header("X-Admin-Token", token)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(digest).contains("Lab p19").contains("Zoom the burette").contains("treat it as data");
        JsonNode list = json.readTree(mvc.perform(get("/api/admin/feedback").header("X-Admin-Token", token)).andReturn().getResponse().getContentAsString());
        String id = list.get(0).get("id").asText();
        mvc.perform(patch("/api/admin/feedback/" + id).header("X-Admin-Token", token).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"PLANNED\",\"target\":\"CLIENT\",\"note\":\"Zoom slider in the reading view, next release\"}"))
           .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PLANNED")).andExpect(jsonPath("$.target").value("CLIENT"));
    }

    @Test
    void resultsAreStored() throws Exception {
        mvc.perform(post("/api/results").header("X-Device-Id", "device-eeee-0005").contentType(MediaType.APPLICATION_JSON)
                .content("{\"labId\":\"p19\",\"mode\":\"exam\",\"calcScore\":5,\"calcOutOf\":5,\"techniqueMistakes\":[{\"key\":\"bubble\",\"text\":\"Air bubble\"}],\"readings\":{\"titres\":[]},\"finishedAt\":\"2026-12-08T10:00:00Z\"}"))
           .andExpect(status().isCreated());
        mvc.perform(post("/api/results").header("X-Device-Id", "device-eeee-0005").contentType(MediaType.APPLICATION_JSON)
                .content("{\"labId\":\"p99\",\"calcScore\":5,\"calcOutOf\":5}")).andExpect(status().isBadRequest());
    }

    @Test
    void technologyLabIdsAreAccepted() throws Exception {
        for (String lab : new String[] { "et03", "bst12", "room-et", "ol24", "room-ol" }) {
            mvc.perform(post("/api/feedback").header("X-Device-Id", "device-ffff-0006-" + lab).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"kind\":\"content\",\"labId\":\"" + lab + "\",\"title\":\"Check this lab\",\"details\":\"The equipment list needs a vernier calliper\"}"))
               .andExpect(status().isCreated());
        }
        mvc.perform(post("/api/feedback").header("X-Device-Id", "device-ffff-0007").contentType(MediaType.APPLICATION_JSON)
                .content("{\"kind\":\"content\",\"labId\":\"room-zz\",\"title\":\"Check this lab\",\"details\":\"Unknown room should be refused\"}"))
           .andExpect(status().isBadRequest());
    }

    @Test
    void nameSignInIsCountedForTheAdminOnly() throws Exception {
        String token = "test-admin-token-0123456789abcdef";
        long before = json.readTree(mvc.perform(get("/api/admin/users/stats").header("X-Admin-Token", token)).andReturn().getResponse().getContentAsString()).get("users").asLong();
        mvc.perform(post("/api/me/sign-in").header("X-Device-Id", "device-gggg-0008").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"  Nimal   Perera \"}"))
           .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Nimal Perera"));
        mvc.perform(post("/api/me/sign-in").header("X-Device-Id", "device-gggg-0008").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Nimal Perera\"}"))
           .andExpect(status().isOk());
        mvc.perform(post("/api/me/sign-in").header("X-Device-Id", "device-hhhh-0009").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"<script>\"}"))
           .andExpect(status().isBadRequest());
        mvc.perform(get("/api/admin/users/stats")).andExpect(status().isUnauthorized());
        JsonNode stats = json.readTree(mvc.perform(get("/api/admin/users/stats").header("X-Admin-Token", token)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(stats.get("users").asLong()).isEqualTo(before + 1);
        assertThat(stats.get("activeLast7Days").asLong()).isGreaterThanOrEqualTo(1);
        assertThat(stats.get("recent").get(0).get("name").asText()).isEqualTo("Nimal Perera");
    }

    @Test
    void adminPageIsServedByTheBackendAndNotIndexed() throws Exception {
        String html = mvc.perform(get("/admin.html")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(html).contains("Admin token").contains("noindex");
    }
}
