package com.codexo.service;

import com.codexo.entity.User;
import com.codexo.repository.SubmissionRepository;
import com.codexo.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

@Service
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    private final UserRepository userRepository;
    private final SubmissionRepository submissionRepository;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    // Active, REAL production Gemini models ordered by capability/availability.
    // Google's API itself confirmed via error response that gemini-2.5-flash,
    // gemini-2.0-flash, and gemini-1.5-flash are all retired/no longer
    // available, and recommends gemini-3.6-flash as the current model.
    private static final String[] MODEL_FALLBACK_CHAIN = {
        "gemini-3.6-flash",       // Primary: current stable workhorse model
        "gemini-3.5-flash",       // Secondary: prior stable Gemini 3 model
        "gemini-3.5-flash-lite"   // Tertiary: lighter/cheaper fallback
    };

    public ChatService(UserRepository userRepository, SubmissionRepository submissionRepository) {
        this.userRepository = userRepository;
        this.submissionRepository = submissionRepository;

        // IMPORTANT: without explicit timeouts, RestTemplate can hang
        // indefinitely on a slow/unreachable model, which — combined with a
        // multi-model fallback chain — easily exceeds the frontend's 15s
        // axios timeout. Keep these short so a bad model fails fast.
        org.springframework.http.client.SimpleClientHttpRequestFactory factory =
                new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(6000);
        this.restTemplate = new RestTemplate(factory);

        this.objectMapper = new ObjectMapper();
    }

    @Async
    public CompletableFuture<String> processChat(String question, String username, boolean isAdmin) {
        try {
            String systemPrompt = "You are the CodeXO AI Assistant. " +
                    "Only answer questions based strictly on the context provided below. " +
                    "If the context does not contain the answer, say 'I do not have access to that data.' " +
                    "Keep answers concise, helpful, and formatted in plain text.\n\n";

            StringBuilder dbContext = new StringBuilder("--- SYSTEM CONTEXT ---\n");

            if (isAdmin) {
                long totalUsers = userRepository.count();
                long totalSubmissions = submissionRepository.count();
                dbContext.append("Role: ADMIN\n")
                         .append("Total Registered Users: ").append(totalUsers).append("\n")
                         .append("Total Platform Submissions: ").append(totalSubmissions).append("\n")
                         .append("You have full access to platform statistics.");
            } else {
                User user = userRepository.findByUsername(username).orElse(null);

                if (user == null) {
                    user = userRepository.findByEmail(username).orElse(null);
                }

                if (user == null) {
                    return CompletableFuture.completedFuture("⚠️ Security Sync Error: I cannot find your account data. Please log in again to refresh your session.");
                }

                long solvedCount = submissionRepository.countByUserIdAndStatus(user.getId(), com.codexo.enums.SubmissionStatus.ACCEPTED);

                dbContext.append("Role: USER\n")
                         .append("User Name: ").append(user.getUsername()).append("\n")
                         .append("Problems Solved: ").append(solvedCount).append("\n")
                         .append("You may only discuss this specific user's data and general coding concepts.");
            }

            dbContext.append("\n----------------------\n\n");
            String finalPrompt = systemPrompt + dbContext.toString() + "User Question: " + question;

            String response = callGeminiApi(finalPrompt);
            return CompletableFuture.completedFuture(response);
        } catch (Exception e) {
            log.error("Safely caught unexpected exception inside processChat async pipeline", e);
            return CompletableFuture.completedFuture("⚠️ AI Assistant encountered an internal issue. Please try again.");
        }
    }

    private String callGeminiApi(String promptText) {
        if (geminiApiKey == null || geminiApiKey.isBlank()) {
            return "⚠️ Gemini API key is missing. Please configure gemini.api.key in application.properties.";
        }

        for (int i = 0; i < MODEL_FALLBACK_CHAIN.length; i++) {
            String model = MODEL_FALLBACK_CHAIN[i];
            boolean isLastModel = (i == MODEL_FALLBACK_CHAIN.length - 1);
            
            try {
                String result = callGeminiModel(model, promptText, isLastModel);
                if (result != null && !result.isBlank()) {
                    return result; 
                }
            } catch (Exception e) {
                log.warn("Model '{}' failed with error: {}. Proceeding to fallback.", model, e.getMessage());
            }
        }
        return "⚠️ All AI model endpoints are currently unreachable. Please verify your API key in Google AI Studio.";
    }

    private String callGeminiModel(String model, String promptText, boolean isLastModel) {
        String url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent";

        Map<String, Object> textPart = new HashMap<>();
        textPart.put("text", promptText);

        Map<String, Object> content = new HashMap<>();
        content.put("parts", List.of(textPart));

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("contents", List.of(content));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-goog-api-key", geminiApiKey);
        
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        // Only retry on the last model in the chain, and only once, with a
        // short backoff — otherwise 3 models x 2 attempts x 1s+ backoff can
        // still blow past the frontend's timeout.
        int maxAttempts = isLastModel ? 2 : 1;
        long backoffMillis = 500L;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                ResponseEntity<String> response = restTemplate.postForEntity(url, entity, String.class);

                if (response.getBody() == null) {
                    return null;
                }

                JsonNode root = objectMapper.readTree(response.getBody());
                JsonNode candidates = root.path("candidates");

                if (!candidates.isArray() || candidates.isEmpty()) {
                    JsonNode promptFeedback = root.path("promptFeedback");
                    if (promptFeedback.has("blockReason")) {
                        log.warn("Prompt was blocked by safety filters: {}", promptFeedback.path("blockReason").asText());
                        return "⚠️ Your query could not be processed due to safety policy constraints.";
                    }
                    return null;
                }

                JsonNode parts = candidates.get(0).path("content").path("parts");
                if (parts.isArray()) {
                    StringBuilder responseText = new StringBuilder();
                    for (JsonNode partNode : parts) {
                        if (partNode.has("text") && !partNode.path("text").asText().isBlank()) {
                            if (responseText.length() > 0) {
                                responseText.append("\n");
                            }
                            responseText.append(partNode.path("text").asText());
                        }
                    }
                    if (responseText.length() > 0) {
                        return responseText.toString().trim();
                    }
                }
                return null;

            } catch (HttpServerErrorException e) {
                log.warn("Server error on model {} (Attempt {}/{}): {}", model, attempt, maxAttempts, e.getStatusCode());
                if (attempt == maxAttempts) {
                    return isLastModel ? "⚠️ AI service is temporarily down. Please try again later." : null;
                }
                try { Thread.sleep(backoffMillis); } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
                backoffMillis *= 2; 

            } catch (HttpClientErrorException e) {
                log.error("Client error (4xx) on model {}: Status={}, Response={}", model, e.getStatusCode(), e.getResponseBodyAsString());
                return null;
                
            } catch (Exception e) {
                log.error("Unexpected network error on model {}: {}", model, e.getMessage());
                return null;
            }
        }

        return null;
    }
}
