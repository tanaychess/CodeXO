package com.codexo.security;

import org.springframework.security.core.Authentication;

public final class AccessGuard {

    private AccessGuard() {
        // Prevent instantiation
    }

    public static boolean isAdmin(Authentication auth) {
        if (auth == null) return false;
        return auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()) || "ADMIN".equals(a.getAuthority()));
    }

    public static boolean isSelf(Authentication auth, String usernameOrEmail) {
        if (auth == null || usernameOrEmail == null) return false;
        String principalName = auth.getName();
        return principalName.equalsIgnoreCase(usernameOrEmail);
    }

    public static boolean isSelfOrAdmin(Authentication auth, String usernameOrEmail) {
        return isAdmin(auth) || isSelf(auth, usernameOrEmail);
    }

    public static boolean isSelfOrAdmin(Authentication auth, Long targetUserId, Long currentUserId) {
        if (isAdmin(auth)) return true;
        return targetUserId != null && targetUserId.equals(currentUserId);
    }
}
