package com.codexo.controller;

import com.codexo.dto.ChatRequest;
import com.codexo.service.ChatService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping("/ask")
    public CompletableFuture<ResponseEntity<String>> askQuestion(@RequestBody ChatRequest request, Authentication authentication) {
        String identity = authentication != null ? authentication.getName() : "anonymous";
        boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));

        return chatService.processChat(request.getQuestion(), identity, isAdmin)
                .thenApply(ResponseEntity::ok)
                .exceptionally(e -> ResponseEntity.ok("⚠️ System Diagnostic: " + e.getMessage()));
    }

    @GetMapping("/health")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> checkHealth() {
        return ResponseEntity.ok(chatService.checkChatHealth());
    }
}
