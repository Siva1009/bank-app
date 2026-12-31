package com.example.bank;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String uniqueEmail() {
        return "test-" + UUID.randomUUID() + "@example.com";
    }

    private String registerCustomer(String email) throws Exception {

        Map<String, Object> request = Map.of(
                "name", "Integration Customer",
                "email", email,
                "password", "TestPass123"
        );

        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode response = objectMapper.readTree(
                result.getResponse().getContentAsString()
        );

        return response.path("customer").path("id").asText();
    }

    private String login(String email, String password) throws Exception {

        Map<String, Object> request = Map.of(
                "email", email,
                "password", password
        );

        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andReturn();

        return objectMapper.readTree(
                result.getResponse().getContentAsString()
        ).path("token").asText();
    }

    private String adminToken() throws Exception {
        return login("admin@bank.local", "admin123");
    }

    private String createSavingsAccount(
            String adminToken,
            String customerId,
            String email,
            double initialDeposit) throws Exception {

        Map<String, Object> customer = Map.of(
                "id", customerId,
                "name", "Integration Customer",
                "email", email
        );

        Map<String, Object> request = Map.of(
                "customer", customer,
                "accountType", "SAVINGS",
                "initialDeposit", initialDeposit
        );

        MvcResult result = mockMvc.perform(post("/api/v1/accounts")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(
                result.getResponse().getContentAsString()
        ).path("accountNumber").asText();
    }

    private String createTestAccount(
            String adminToken,
            double initialDeposit) throws Exception {

        String email = uniqueEmail();
        String customerId = registerCustomer(email);

        return createSavingsAccount(
                adminToken,
                customerId,
                email,
                initialDeposit
        );
    }

    // TEST 1: Public health endpoint.

    @Test
    void shouldReturnHealthyStatus() throws Exception {

        mockMvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    // TEST 2: Register a new customer.

    @Test
    void shouldRegisterCustomer() throws Exception {

        Map<String, Object> request = Map.of(
                "name", "New Customer",
                "email", uniqueEmail(),
                "password", "TestPass123"
        );

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.customer.role").value("CUSTOMER"));
    }

    // TEST 3: Reject duplicate registration.

    @Test
    void shouldRejectDuplicateRegistration() throws Exception {

        String email = uniqueEmail();

        registerCustomer(email);

        Map<String, Object> request = Map.of(
                "name", "Duplicate Customer",
                "email", email,
                "password", "TestPass123"
        );

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict());
    }

    // TEST 4: Login successfully.

    @Test
    void shouldLoginSuccessfully() throws Exception {

        String email = uniqueEmail();

        registerCustomer(email);

        Map<String, Object> request = Map.of(
                "email", email,
                "password", "TestPass123"
        );

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.customer.email").value(email));
    }

    // TEST 5: Reject invalid login credentials.

    @Test
    void shouldRejectInvalidLogin() throws Exception {

        Map<String, Object> request = Map.of(
                "email", "unknown@example.com",
                "password", "WrongPass123"
        );

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized());
    }

    // TEST 6: Retrieve accounts.

    @Test
    void shouldRetrieveAccounts() throws Exception {

        mockMvc.perform(get("/api/v1/accounts")
                        .header("Authorization", "Bearer " + adminToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());
    }

    // TEST 7: Retrieve accounts with pagination.

    @Test
    void shouldRetrieveAccountsWithPagination() throws Exception {

        mockMvc.perform(get("/api/v1/accounts")
                        .param("page", "0")
                        .param("size", "5")
                        .header("Authorization", "Bearer " + adminToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.size").value(5));
    }

    // TEST 8: Reject invalid pagination parameters.

    @Test
    void shouldRejectInvalidPagination() throws Exception {

        mockMvc.perform(get("/api/v1/accounts")
                        .param("page", "-1")
                        .param("size", "200")
                        .header("Authorization", "Bearer " + adminToken()))
                .andExpect(status().isBadRequest());
    }

    // TEST 9: ADMIN can open a savings account.

    @Test
    void shouldAllowAdminToOpenAccount() throws Exception {

        String email = uniqueEmail();
        String customerId = registerCustomer(email);

        String accountNumber = createSavingsAccount(
                adminToken(),
                customerId,
                email,
                2000.0
        );

        assertNotNull(accountNumber);
        assertFalse(accountNumber.isBlank());
    }

    // TEST 10: CUSTOMER cannot open an account.

    @Test
    void shouldDenyCustomerAccountCreation() throws Exception {

        String email = uniqueEmail();
        registerCustomer(email);

        String customerToken = login(email, "TestPass123");

        Map<String, Object> customer = Map.of(
                "id", "CUSTOMER_TEST",
                "name", "Integration Customer",
                "email", email
        );

        Map<String, Object> request = Map.of(
                "customer", customer,
                "accountType", "SAVINGS",
                "initialDeposit", 2000.0
        );

        mockMvc.perform(post("/api/v1/accounts")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }

    // TEST 11: Retrieve account details.

    @Test
    void shouldRetrieveAccountDetails() throws Exception {

        String token = adminToken();
        String accountNumber = createTestAccount(token, 2000.0);

        mockMvc.perform(get("/api/v1/accounts/" + accountNumber)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountNumber").value(accountNumber))
                .andExpect(jsonPath("$.balance").value(2000.0));
    }

    // TEST 12: Deposit money.

    @Test
    void shouldDepositMoney() throws Exception {

        String token = adminToken();
        String accountNumber = createTestAccount(token, 2000.0);

        Map<String, Object> request = Map.of(
                "accountNumber", accountNumber,
                "amount", 500.0
        );

        mockMvc.perform(post("/api/v1/transactions/deposit")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.account.balance").value(2500.0));
    }

    // TEST 13: Withdraw money.

    @Test
    void shouldWithdrawMoney() throws Exception {

        String token = adminToken();
        String accountNumber = createTestAccount(token, 2000.0);

        Map<String, Object> request = Map.of(
                "accountNumber", accountNumber,
                "amount", 500.0
        );

        mockMvc.perform(post("/api/v1/transactions/withdraw")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.account.balance").value(1500.0));
    }

    // TEST 14: Transfer money between accounts.

    @Test
    void shouldTransferMoney() throws Exception {

        String token = adminToken();

        String source = createTestAccount(token, 2000.0);
        String destination = createTestAccount(token, 1000.0);

        Map<String, Object> request = Map.of(
                "fromAccount", source,
                "toAccount", destination,
                "amount", 100.0
        );

        mockMvc.perform(post("/api/v1/transactions/transfer")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk());
    }

    // TEST 15: Repeated transfer with the same idempotency key.

    @Test
    void shouldReturnCachedResponseForRepeatedTransfer() throws Exception {

        String token = adminToken();

        String source = createTestAccount(token, 2000.0);
        String destination = createTestAccount(token, 1000.0);

        String key = UUID.randomUUID().toString();

        Map<String, Object> request = Map.of(
                "fromAccount", source,
                "toAccount", destination,
                "amount", 100.0
        );

        String body = objectMapper.writeValueAsString(request);

        MvcResult first = mockMvc.perform(post("/api/v1/transactions/transfer")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", key)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();

        MvcResult second = mockMvc.perform(post("/api/v1/transactions/transfer")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", key)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();

        assertEquals(
                first.getResponse().getContentAsString(),
                second.getResponse().getContentAsString()
        );
    }

    // TEST 16: Reject unauthenticated API access.

    @Test
    void shouldRejectUnauthorizedAccountAccess() throws Exception {

        mockMvc.perform(get("/api/v1/accounts"))
                .andExpect(status().isUnauthorized());
    }
}
