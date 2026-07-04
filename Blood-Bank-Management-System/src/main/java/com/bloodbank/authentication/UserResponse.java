package com.bloodbank.authentication;

import com.bloodbank.user.User;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class UserResponse {
    private String token;
    private Long id;
    private String fullName;
    private String username;
    private String email;
    private String role;
    private String phone;
    private String photo;

    public static UserResponse fromUser(User user, String token) {
        if (user == null) return null;
        return UserResponse.builder()
                .token(token)
                .id(user.getId())
                .fullName(user.getFullName())
                .username(user.getUsername())
                .email(user.getEmail())
                .role(user.getRole().name())
                .phone(user.getPhone())
                .photo(user.getPhoto())
                .build();
    }
}
