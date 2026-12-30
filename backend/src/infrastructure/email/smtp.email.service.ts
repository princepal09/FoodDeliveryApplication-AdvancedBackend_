import { EmailService } from './email.service.js';
import nodemailer, { Transporter } from 'nodemailer';
import { injectable } from 'tsyringe';
import { smtpConfig, smtpOptions } from '../../app/config/smtp.config.js';

@injectable()
export class SmtpService implements EmailService {
  private readonly transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport(smtpOptions);
  }

  async sendVerificationEmail(email: string, verificationUrl: string): Promise<boolean> {
    try {
      await this.transporter.sendMail({
        from: smtpConfig.from,
        to: email,
        subject: '[ACTION REQUIRED] Please Verify Your Email',

        text: `Verify your FoodFlow account by visiting this link:
${verificationUrl}`,

        html: `
          <!DOCTYPE html>
          <html lang="en">
            <head>
              <meta charset="UTF-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              <title>Verify Your Email</title>
            </head>

            <body style="
              margin: 0;
              padding: 30px 15px;
              background-color: #f4f4f5;
              font-family: Arial, sans-serif;
            ">
              <div style="
                max-width: 500px;
                margin: 0 auto;
                padding: 30px;
                background-color: #ffffff;
                border-radius: 8px;
              ">
                <h2 style="color: #18181b;">
                  Welcome to FoodFlow!
                </h2>

                <p style="color: #52525b; line-height: 1.6;">
                  Thank you for creating your FoodFlow account.
                  Please verify your email address to activate your account.
                </p>

                <div style="text-align: center; margin: 30px 0;">
                  <a
                    href="${verificationUrl}"
                    style="
                      display: inline-block;
                      padding: 12px 25px;
                      background-color: #2563eb;
                      color: #ffffff;
                      text-decoration: none;
                      border-radius: 6px;
                      font-weight: bold;
                    "
                  >
                    Verify Email Address
                  </a>
                </div>

                <p style="color: #71717a; font-size: 13px; line-height: 1.6;">
                  If the button doesn't work, copy and paste this link
                  into your browser:
                </p>

                <p style="word-break: break-all; font-size: 13px;">
                  <a href="${verificationUrl}">
                    ${verificationUrl}
                  </a>
                </p>

                <p style="color: #71717a; font-size: 13px;">
                  If you didn't create a FoodFlow account, you can
                  safely ignore this email.
                </p>

                <hr style="border: none; border-top: 1px solid #e4e4e7;" />

                <p style="color: #a1a1aa; font-size: 12px; text-align: center;">
                  © ${new Date().getFullYear()} FoodFlow. All rights reserved.
                </p>
              </div>
            </body>
          </html>
        `,
      });

      return true;
    } catch (error) {
      console.error('Failed to send verification email:', error);
      return false;
    }
  }

  async sendResetPasswordEmail(email: string, resetPasswordUrl: string): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: smtpConfig.from,
        to: email,
        subject: '[ACTION REQUIRED] Reset Your FoodFlow Password',

        text: `We received a request to reset your FoodFlow account password.

  Reset your password by visiting this link:
  ${resetPasswordUrl}

  If you didn't request a password reset, you can safely ignore this email.`,

        html: `
          <!DOCTYPE html>
          <html lang="en">
            <head>
              <meta charset="UTF-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              <title>Reset Your Password</title>
            </head>

            <body style="
              margin: 0;
              padding: 30px 15px;
              background-color: #f4f4f5;
              font-family: Arial, sans-serif;
            ">
              <div style="
                max-width: 500px;
                margin: 0 auto;
                padding: 30px;
                background-color: #ffffff;
                border-radius: 8px;
              ">
                <h2 style="color: #18181b;">
                  Password Reset Request
                </h2>

                <p style="color: #52525b; line-height: 1.6;">
                  We received a request to reset your FoodFlow account password.
                  Click the button below to choose a new password.
                </p>

                <div style="text-align: center; margin: 30px 0;">
                  <a
                    href="${resetPasswordUrl}"
                    style="
                      display: inline-block;
                      padding: 12px 25px;
                      background-color: #2563eb;
                      color: #ffffff;
                      text-decoration: none;
                      border-radius: 6px;
                      font-weight: bold;
                    "
                  >
                    Reset Password
                  </a>
                </div>

                <p style="color: #71717a; font-size: 13px; line-height: 1.6;">
                  If the button doesn't work, copy and paste this link
                  into your browser:
                </p>

                <p style="word-break: break-all; font-size: 13px;">
                  <a href="${resetPasswordUrl}">
                    ${resetPasswordUrl}
                  </a>
                </p>

                <p style="color: #71717a; font-size: 13px; line-height: 1.6;">
                  If you didn't request a password reset, you can safely
                  ignore this email. Your password will remain unchanged.
                </p>

                <p style="color: #71717a; font-size: 13px;">
                  For security reasons, this password reset link will expire shortly.
                </p>

                <hr style="border: none; border-top: 1px solid #e4e4e7;" />

                <p style="color: #a1a1aa; font-size: 12px; text-align: center;">
                  © ${new Date().getFullYear()} FoodFlow. All rights reserved.
                </p>
              </div>
            </body>
          </html>
        `,
      });
    } catch (error) {
      console.error('Failed to send password reset email:', error);
      throw error;
    }
  }
}
