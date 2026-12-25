package com.energiai.backend.auth;

import com.energiai.backend.auth.dto.LoginRequest;
import com.energiai.backend.auth.dto.RegisterRequest;
import com.energiai.backend.auth.dto.TokenResponse;
import com.energiai.backend.exception.ConflictException;
import com.energiai.backend.exception.InvalidCredentialsException;
import com.energiai.backend.exception.ValidationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Locale;

@Service
public class AuthService {

    private static final ZoneId TIME_ZONE = ZoneId.of("America/Argentina/Buenos_Aires");
    private static final int MAX_BCRYPT_BYTES = 72;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, TokenService tokenService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
    }

    @Transactional
    public TokenResponse register(RegisterRequest request) {
        if (exceedsBcryptLimit(request.password())) {
            throw new ValidationException("La contraseña no puede superar los 72 bytes");
        }
        String normalizedEmail = normalizeEmail(request.email());
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ConflictException("El email ya está registrado");
        }

        User user = new User(
                request.nombre().trim(),
                normalizedEmail,
                passwordEncoder.encode(request.password()),
                LocalDateTime.now(TIME_ZONE).withNano(0)
        );
        User savedUser = userRepository.save(user);
        return tokenService.generateToken(savedUser);
    }

    @Transactional(readOnly = true)
    public TokenResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(normalizeEmail(request.email()))
                .filter(u -> !exceedsBcryptLimit(request.password())
                        && passwordEncoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> new InvalidCredentialsException("Email o contraseña incorrectos"));
        return tokenService.generateToken(user);
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private boolean exceedsBcryptLimit(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > MAX_BCRYPT_BYTES;
    }
}
