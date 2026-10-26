const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: "smtp-relay.brevo.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.BREVO_USER,   // the login they give you (usually your account email)
      pass: process.env.BREVO_PASS,   // the SMTP password they generate
    },
  });

async function sendEmail({ to, subject, html }) {
  return transporter.sendMail({
   from: `Odyssey <${process.env.SENDER_EMAIL}>`,
    to,
    subject,
    html,
  });
}

module.exports = { sendEmail };
