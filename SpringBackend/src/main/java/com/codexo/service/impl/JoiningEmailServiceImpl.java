package com.codexo.service.impl;

import com.codexo.service.JoiningEmailService;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class JoiningEmailServiceImpl implements JoiningEmailService {

    private static final Logger log = LoggerFactory.getLogger(JoiningEmailServiceImpl.class);

    private final JavaMailSender mailSender;

    public JoiningEmailServiceImpl(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Async
    @Override
    public void sendWelcomeKit(String toEmail, String fullName) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setSubject("Welcome to CodeXO! 🚀 Your Exclusive Joining Kit");

            String htmlContent = buildEmailTemplate(fullName);
            helper.setText(htmlContent, true);

            mailSender.send(message);
            log.info("Successfully sent welcome email to {}", toEmail);
        } catch (MessagingException e) {
            log.error("Failed to send joining kit email to: {}", toEmail, e);
        } catch (Exception e) {
            log.error("Unexpected error occurred while sending joining kit email to: {}", toEmail, e);
        }
    }

    private String buildEmailTemplate(String name) {
        return """
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');
                </style>
            </head>
            <body style="margin: 0; padding: 0; background-color: #fafafa; font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #18181b; -webkit-font-smoothing: antialiased;">
                
                <table width="100%%" cellpadding="0" cellspacing="0" style="background-color: #fafafa; padding: 40px 20px;">
                    <tr>
                        <td align="center">
                            <table width="100%%" max-width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);">
                                
                                <tr>
                                    <td style="padding: 24px 28px; background-color: #fafafa; border-bottom: 1px solid #e4e4e7;">
                                        <h2 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.03em; color: #18181b;">
                                            Code<span style="color: #ef4444;">XO</span>
                                        </h2>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="padding: 32px 28px 20px 28px;">
                                        <h3 style="margin: 0 0 10px 0; font-size: 20px; font-weight: 800; color: #18181b;">Welcome aboard, %s! 🚀</h3>
                                        <p style="margin: 0; font-size: 14px; color: #52525b; font-weight: 600; line-height: 1.6;">
                                            Your premium engineering engine is ready. We are thrilled to have you join our global community of developers. Here is your official joining kit to help you dominate the leaderboard.
                                        </p>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="padding: 10px 28px 30px 28px;">
                                        
                                        <div style="background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 12px; padding: 18px; margin-bottom: 16px; box-shadow: 0 2px 6px rgba(0,0,0,0.01);">
                                            <div style="display: inline-block; padding: 8px; border-radius: 8px; background-color: rgba(22, 163, 74, 0.08); color: #16a34a; font-size: 11px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px;">
                                                Playground
                                            </div>
                                            <h4 style="margin: 0 0 4px 0; font-size: 15px; font-weight: 800; color: #18181b;">Cloud Workspace</h4>
                                            <p style="margin: 0; font-size: 13px; color: #71717a; font-weight: 600; line-height: 1.5;">
                                                Write, execute, and test code in multiple languages directly from your browser with zero local setup.
                                            </p>
                                        </div>

                                        <div style="background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 12px; padding: 18px; margin-bottom: 16px; box-shadow: 0 2px 6px rgba(0,0,0,0.01);">
                                            <div style="display: inline-block; padding: 8px; border-radius: 8px; background-color: rgba(239, 68, 68, 0.08); color: #ef4444; font-size: 11px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px;">
                                                Compete
                                            </div>
                                            <h4 style="margin: 0 0 4px 0; font-size: 15px; font-weight: 800; color: #18181b;">Live Contests</h4>
                                            <p style="margin: 0; font-size: 13px; color: #71717a; font-weight: 600; line-height: 1.5;">
                                                Enter the Contest Lobby. Challenge developers worldwide in real-time, rank up, and earn podium spots.
                                            </p>
                                        </div>

                                        <div style="background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 12px; padding: 18px; margin-bottom: 16px; box-shadow: 0 2px 6px rgba(0,0,0,0.01);">
                                            <div style="display: inline-block; padding: 8px; border-radius: 8px; background-color: rgba(59, 130, 246, 0.08); color: #3b82f6; font-size: 11px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px;">
                                                AI Assistant
                                            </div>
                                            <h4 style="margin: 0 0 4px 0; font-size: 15px; font-weight: 800; color: #18181b;">Smart ChatBot</h4>
                                            <p style="margin: 0; font-size: 13px; color: #71717a; font-weight: 600; line-height: 1.5;">
                                                Stuck on a bug? Use our intelligent chatbot to debug, optimize, and learn new concepts instantly.
                                            </p>
                                        </div>
                                        
                                        <div style="background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 12px; padding: 18px; margin-bottom: 24px; box-shadow: 0 2px 6px rgba(0,0,0,0.01);">
                                            <div style="display: inline-block; padding: 8px; border-radius: 8px; background-color: rgba(245, 158, 11, 0.08); color: #d97706; font-size: 11px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px;">
                                                Upskill
                                            </div>
                                            <h4 style="margin: 0 0 4px 0; font-size: 15px; font-weight: 800; color: #18181b;">Courses & Certificates</h4>
                                            <p style="margin: 0; font-size: 13px; color: #71717a; font-weight: 600; line-height: 1.5;">
                                                Complete structured challenges and earn cryptographically secure certificates to showcase your mastery.
                                            </p>
                                        </div>

                                        <table width="100%%" cellpadding="0" cellspacing="0">
                                            <tr>
                                                <td align="center">
                                                    <a href="http://localhost:5173/dashboard" style="display: inline-block; background-color: #ef4444; color: #ffffff; padding: 14px 32px; border-radius: 8px; font-weight: 700; font-size: 14px; text-decoration: none; box-shadow: 0 4px 12px rgba(239, 68, 68, 0.25);">
                                                        Enter Dashboard
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>

                                <tr>
                                    <td align="center" style="padding: 24px; background-color: #fafafa; border-top: 1px solid #e4e4e7;">
                                        <p style="margin: 0; font-size: 12px; font-weight: 700; color: #a1a1aa; text-transform: uppercase; letter-spacing: 0.05em;">
                                            Happy Coding!
                                        </p>
                                        <p style="margin: 6px 0 0 0; font-size: 11px; color: #71717a; font-weight: 600;">
                                            © 2026 CodeXO Platform. All rights reserved.
                                        </p>
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
            """.formatted(name);
    }
}
