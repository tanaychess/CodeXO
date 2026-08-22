package com.codexo.controller;

import com.codexo.dto.CertificateDto;
import com.codexo.entity.User;
import com.codexo.exception.ResourceNotFoundException;
import com.codexo.repository.UserRepository;
import com.codexo.service.CertificateService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/certificates")
@RequiredArgsConstructor
public class CertificateController {

    private final CertificateService certificateService;
    private final UserRepository userRepository;

    @GetMapping("/admin/all")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ADMIN')")
    public ResponseEntity<List<CertificateDto>> getAllCertificates() {
        return ResponseEntity.ok(certificateService.getAllCertificates());
    }

    @PostMapping("/admin/issue")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ADMIN')")
    public ResponseEntity<?> issueManualCertificate(@RequestBody Map<String, String> payload) {
        String userTarget = payload.get("username");
        if (userTarget == null || userTarget.isBlank()) {
            userTarget = payload.get("email");
        }
        if (userTarget == null || userTarget.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Target username or email is required."));
        }

        String title = payload.get("title");
        String description = payload.get("description");
        String milestoneType = payload.get("milestoneType");

        CertificateDto dto = certificateService.issueManualCertificate(userTarget, title, description, milestoneType);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/my")
    public ResponseEntity<List<CertificateDto>> getMyCertificates(Authentication auth) {
        Long userId = extractUserIdFromAuth(auth);
        return ResponseEntity.ok(certificateService.getUserCertificates(userId));
    }

    @PostMapping("/claim/{milestoneType}")
    public ResponseEntity<?> claimCertificate(
            @PathVariable String milestoneType,
            Authentication auth
    ) {
        Long userId = extractUserIdFromAuth(auth);
        CertificateDto claimed = certificateService.claimCertificate(userId, milestoneType);
        return ResponseEntity.ok(claimed);
    }

    @GetMapping("/public/verify/{hash}")
    public ResponseEntity<CertificateDto> verifyCertificate(@PathVariable String hash) {
        return ResponseEntity.ok(certificateService.verifyCertificateByHash(hash));
    }

    private Long extractUserIdFromAuth(Authentication auth) {
        if (auth == null || auth.getName() == null) {
            throw new ResourceNotFoundException("Unauthenticated request.");
        }
        String principal = auth.getName();
        User user = userRepository.findByUsername(principal)
                .or(() -> userRepository.findByEmail(principal))
                .orElseThrow(() -> new ResourceNotFoundException("User not found for identity: " + principal));
        return user.getId();
    }
}
