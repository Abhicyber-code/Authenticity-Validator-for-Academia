import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: Transporter;

  constructor(private readonly configService: ConfigService) {
    this.transporter = nodemailer.createTransporter({
      host: this.configService.get<string>('SMTP_HOST', 'localhost'),
      port: this.configService.get<number>('SMTP_PORT', 587),
      secure: this.configService.get<boolean>('SMTP_SECURE', false),
      auth: {
        user: this.configService.get<string>('SMTP_USER'),
        pass: this.configService.get<string>('SMTP_PASS'),
      },
    });
  }

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    const verificationUrl = `${this.configService.get<string>('FRONTEND_URL')}/verify-email?token=${token}`;
    
    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM', 'noreply@bramha.dev'),
      to: email,
      subject: 'Verify Your Email - Bramha',
      html: this.getVerificationEmailTemplate(verificationUrl),
      text: `Please verify your email by clicking this link: ${verificationUrl}`,
    };

    await this.transporter.sendMail(mailOptions);
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${this.configService.get<string>('FRONTEND_URL')}/reset-password?token=${token}`;
    
    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM', 'noreply@bramha.dev'),
      to: email,
      subject: 'Reset Your Password - Bramha',
      html: this.getPasswordResetEmailTemplate(resetUrl),
      text: `Reset your password by clicking this link: ${resetUrl}`,
    };

    await this.transporter.sendMail(mailOptions);
  }

  async sendWelcomeEmail(email: string, firstName: string): Promise<void> {
    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM', 'noreply@bramha.dev'),
      to: email,
      subject: 'Welcome to Bramha - Academic Certificate Validator',
      html: this.getWelcomeEmailTemplate(firstName),
      text: `Welcome to Bramha, ${firstName}! Your account has been created successfully.`,
    };

    await this.transporter.sendMail(mailOptions);
  }

  async sendCertificateIssuedNotification(
    email: string,
    certificateTitle: string,
    studentName: string,
    verificationUrl: string
  ): Promise<void> {
    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM', 'noreply@bramha.dev'),
      to: email,
      subject: 'Certificate Issued - Bramha',
      html: this.getCertificateIssuedEmailTemplate(certificateTitle, studentName, verificationUrl),
      text: `A certificate "${certificateTitle}" has been issued for ${studentName}. Verify at: ${verificationUrl}`,
    };

    await this.transporter.sendMail(mailOptions);
  }

  async sendCertificateRevokedNotification(
    email: string,
    certificateTitle: string,
    reason: string
  ): Promise<void> {
    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM', 'noreply@bramha.dev'),
      to: email,
      subject: 'Certificate Revoked - Bramha',
      html: this.getCertificateRevokedEmailTemplate(certificateTitle, reason),
      text: `Certificate "${certificateTitle}" has been revoked. Reason: ${reason}`,
    };

    await this.transporter.sendMail(mailOptions);
  }

  private getVerificationEmailTemplate(verificationUrl: string): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verify Your Email</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { 
            display: inline-block; 
            background: #4F46E5; 
            color: white; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 5px; 
            margin: 20px 0; 
          }
          .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Bramha</h1>
            <p>Academic Certificate Authenticity Validator</p>
          </div>
          <div class="content">
            <h2>Verify Your Email Address</h2>
            <p>Thank you for registering with Bramha! Please click the button below to verify your email address and activate your account.</p>
            <a href="${verificationUrl}" class="button">Verify Email</a>
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p><a href="${verificationUrl}">${verificationUrl}</a></p>
            <p>This verification link will expire in 24 hours for security reasons.</p>
          </div>
          <div class="footer">
            <p>© 2024 Bramha. All rights reserved.</p>
            <p>If you didn't create this account, please ignore this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private getPasswordResetEmailTemplate(resetUrl: string): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reset Your Password</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { 
            display: inline-block; 
            background: #DC2626; 
            color: white; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 5px; 
            margin: 20px 0; 
          }
          .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Bramha</h1>
            <p>Academic Certificate Authenticity Validator</p>
          </div>
          <div class="content">
            <h2>Reset Your Password</h2>
            <p>We received a request to reset your password. Click the button below to create a new password:</p>
            <a href="${resetUrl}" class="button">Reset Password</a>
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p><a href="${resetUrl}">${resetUrl}</a></p>
            <p>This reset link will expire in 1 hour for security reasons.</p>
            <p><strong>If you didn't request this password reset, please ignore this email or contact support if you have concerns.</strong></p>
          </div>
          <div class="footer">
            <p>© 2024 Bramha. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private getWelcomeEmailTemplate(firstName: string): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to Bramha</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .feature { margin: 15px 0; padding: 10px; background: white; border-radius: 5px; }
          .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to Bramha!</h1>
            <p>Academic Certificate Authenticity Validator</p>
          </div>
          <div class="content">
            <h2>Hello ${firstName},</h2>
            <p>Welcome to Bramha! Your account has been successfully created. You can now:</p>
            
            <div class="feature">
              <h3>🎓 Issue Certificates</h3>
              <p>Create and issue verifiable academic certificates with blockchain security</p>
            </div>
            
            <div class="feature">
              <h3>🔍 Verify Authenticity</h3>
              <p>Instantly verify the authenticity of any certificate using our AI-powered system</p>
            </div>
            
            <div class="feature">
              <h3>📱 Mobile Access</h3>
              <p>Access your certificates anywhere with our PWA mobile application</p>
            </div>
            
            <div class="feature">
              <h3>🔒 Blockchain Security</h3>
              <p>All certificates are secured on the blockchain with IPFS storage</p>
            </div>
            
            <p>Get started by logging into your dashboard and exploring the features.</p>
          </div>
          <div class="footer">
            <p>© 2024 Bramha. All rights reserved.</p>
            <p>Need help? Contact us at support@bramha.dev</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private getCertificateIssuedEmailTemplate(
    certificateTitle: string,
    studentName: string,
    verificationUrl: string
  ): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Certificate Issued</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #10B981; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .certificate-info { background: white; padding: 15px; border-radius: 5px; margin: 20px 0; }
          .button { 
            display: inline-block; 
            background: #10B981; 
            color: white; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 5px; 
            margin: 20px 0; 
          }
          .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Certificate Issued</h1>
            <p>Bramha - Academic Certificate Validator</p>
          </div>
          <div class="content">
            <h2>Certificate Successfully Issued</h2>
            <p>A new certificate has been issued and recorded on the blockchain.</p>
            
            <div class="certificate-info">
              <h3>Certificate Details:</h3>
              <p><strong>Title:</strong> ${certificateTitle}</p>
              <p><strong>Issued to:</strong> ${studentName}</p>
              <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
            
            <p>You can verify this certificate at any time using the link below:</p>
            <a href="${verificationUrl}" class="button">Verify Certificate</a>
            
            <p>The certificate is now permanently recorded on the blockchain and can be verified by anyone with the verification link.</p>
          </div>
          <div class="footer">
            <p>© 2024 Bramha. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private getCertificateRevokedEmailTemplate(certificateTitle: string, reason: string): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Certificate Revoked</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #DC2626; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .revocation-info { background: #FEF2F2; border: 1px solid #FECACA; padding: 15px; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; color: #666; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Certificate Revoked</h1>
            <p>Bramha - Academic Certificate Validator</p>
          </div>
          <div class="content">
            <h2>Certificate Revocation Notice</h2>
            <p>This is to inform you that a certificate has been revoked.</p>
            
            <div class="revocation-info">
              <h3>Revocation Details:</h3>
              <p><strong>Certificate:</strong> ${certificateTitle}</p>
              <p><strong>Revocation Date:</strong> ${new Date().toLocaleDateString()}</p>
              <p><strong>Reason:</strong> ${reason}</p>
            </div>
            
            <p>This certificate is no longer valid and will fail verification checks. The revocation has been recorded on the blockchain.</p>
            
            <p>If you have any questions about this revocation, please contact the issuing institution.</p>
          </div>
          <div class="footer">
            <p>© 2024 Bramha. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}