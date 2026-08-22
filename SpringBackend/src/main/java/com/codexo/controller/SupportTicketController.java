package com.codexo.controller;

import com.codexo.dto.SupportTicketDto;
import com.codexo.entity.User;
import com.codexo.exception.ResourceNotFoundException;
import com.codexo.repository.UserRepository;
import com.codexo.security.AccessGuard;
import com.codexo.service.SupportTicketService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/support")
@RequiredArgsConstructor
public class SupportTicketController {

    private final SupportTicketService supportTicketService;
    private final UserRepository userRepository;

    @PostMapping
    public ResponseEntity<SupportTicketDto> createTicket(@RequestBody SupportTicketDto ticketDto, Authentication auth) {
        User currentUser = userRepository.findByEmail(auth.getName())
                .or(() -> userRepository.findByUsername(auth.getName()))
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));

        ticketDto.setUserId(currentUser.getId());
        
        SupportTicketDto createdTicket = supportTicketService.createTicket(ticketDto);
        return new ResponseEntity<>(createdTicket, HttpStatus.CREATED);
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<SupportTicketDto>> getUserTickets(@PathVariable Long userId, Authentication auth) {
        User currentUser = userRepository.findByEmail(auth.getName())
                .or(() -> userRepository.findByUsername(auth.getName()))
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));

        if (!AccessGuard.isSelfOrAdmin(auth, userId, currentUser.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        return ResponseEntity.ok(supportTicketService.getTicketsByUserId(userId));
    }

    @GetMapping("/admin/all")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ADMIN')") 
    public ResponseEntity<List<SupportTicketDto>> getAllTickets() {
        return ResponseEntity.ok(supportTicketService.getAllTickets());
    }

    @PutMapping("/admin/{id}/status")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ADMIN')") 
    public ResponseEntity<SupportTicketDto> updateTicketStatus(
            @PathVariable Long id, 
            @RequestParam String status) {
        return ResponseEntity.ok(supportTicketService.updateTicketStatus(id, status));
    }

    @PutMapping("/admin/{id}/resolve")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ADMIN')") 
    public ResponseEntity<SupportTicketDto> resolveTicket(
            @PathVariable Long id, 
            @RequestParam String status, 
            @RequestParam(required = false) String response) {
        return ResponseEntity.ok(supportTicketService.resolveTicket(id, status, response));
    }

    @DeleteMapping("/admin/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ADMIN')") 
    public ResponseEntity<String> deleteTicket(@PathVariable Long id) {
        supportTicketService.deleteTicket(id);
        return ResponseEntity.ok("Ticket deleted successfully.");
    }
}
