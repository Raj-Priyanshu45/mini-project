package com.college.miniproject.Controller;

import com.college.miniproject.Dto.ChatRequest;
import com.college.miniproject.Service.ChatCompletionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicChatController {

    private static final int MAX_CHARS = 2000;

    private final ChatCompletionService chatService;

    @Operation(summary = "Public, stateless chat: text in, model reply out (no auth, no history)")
    @SecurityRequirements   // removes the lock icon in Swagger for this endpoint
    @PostMapping("/chat")
    public Map<String, String> chat(@RequestBody ChatRequest req) {
        String msg = req.message();
        if (msg == null || msg.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "message is required");
        }
        if (msg.length() > MAX_CHARS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "message must be at most " + MAX_CHARS + " characters");
        }
        return Map.of("reply", chatService.respondOnce(msg));
    }
}