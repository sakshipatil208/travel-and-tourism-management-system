package com.voyageiq.security;

import com.voyageiq.domain.entity.User;
import com.voyageiq.domain.repository.UserRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Production DB-backed UserDetailsService replacing Spring Boot's default generated in-memory user.
 */
@Service
public class DatabaseUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public DatabaseUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User u = userRepository.findByEmailIgnoreCase(username)
            .orElseThrow(() -> new UsernameNotFoundException("Account not found: " + username));
        return new org.springframework.security.core.userdetails.User(
            u.getEmail(),
            u.getPasswordHash(),
            "ACTIVE".equals(u.getStatus()),
            true,
            true,
            !"SUSPENDED".equals(u.getStatus()),
            List.of(new SimpleGrantedAuthority(u.getRole()))
        );
    }
}
