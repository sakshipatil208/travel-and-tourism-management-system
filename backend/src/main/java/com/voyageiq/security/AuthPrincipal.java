package com.voyageiq.security;

public record AuthPrincipal(Long userId, String email, String role, String fullName) {
}
