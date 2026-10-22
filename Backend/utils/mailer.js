const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL,
    pass: process.env.GMAIL_PASSWORD,
  },
});

async function sendEmail({ to, subject, html }) {
  return transporter.sendMail({
   from: `Odyssey <${process.env.GMAIL}>`,
    to,
    subject,
    html,
  });
}

module.exports = { sendEmail };
