# AWS Infrastructure Setup

This section documents the AWS setup completed for the Hospital Appointment System. The screenshots below are the actual AWS console screenshots.

## 1. IAM Security – MFA Enabled

The IAM dashboard screenshot shows:
- Root user MFA is enabled.
- Root user has no active access keys.
- AWS security recommendations count is 0.

![IAM MFA enabled](assets/iam-mfa.png)

## 2. Amazon S3 Bucket Created

The S3 screenshot shows that the following bucket was successfully created:
- **Bucket name:** `hospital-appointment-assets-2026-266868108288-ap-south-1-an`
- **AWS Region:** Asia Pacific (Mumbai) – `ap-south-1`
- **Bucket type:** General purpose

The bucket was configured with Block Public Access enabled and default SSE-S3 encryption during creation. No sample file upload is shown in this screenshot.

![S3 bucket created](assets/s3-bucket.png)

## 3. Amazon EC2 Instance

The EC2 screenshot shows the instance created for the project:
- **Instance name:** Hospital-Appointment-Server
- **Instance type:** `t3.micro`
- **AWS Region:** Asia Pacific (Mumbai) – `ap-south-1`
- **Instance state in screenshot:** Stopped

The instance was launched using Ubuntu Server 24.04 LTS (64-bit x86) with an 8 GiB gp3 root volume. It is stopped currently; the screenshot does not show an active application deployment.

![EC2 instance stopped](assets/ec2-stopped.png)
