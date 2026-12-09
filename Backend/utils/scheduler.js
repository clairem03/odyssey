const cron = require("node-cron");
const pool = require("../db");
const { sendEmail } = require("./mailer");

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

// Daily at 8 AM — remind participants whose trip starts in 2 days
cron.schedule("0 8 * * *", async () => {
  try {
    const result = await pool.query(
      `SELECT u.email, u.first_name, p.program_name, p.start_date, p.itinerary, p.packing_list
       FROM registrations r
       JOIN users u ON u.user_id = r.user_id
       JOIN programs p ON p.program_id = r.program_id
       WHERE r.status = 'active'
         AND p.start_date::date = CURRENT_DATE + INTERVAL '2 days'`
    );

    await Promise.all(result.rows.map(({ email, first_name, program_name, start_date, itinerary, packing_list }) => {
      const date = new Date(start_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
      const itinerarySection = itinerary
        ? `<h3>Itinerary</h3><p>${escapeHtml(itinerary).replace(/\n/g, "<br>")}</p>`
        : "";
      const packingSection = packing_list
        ? `<h3>Packing List</h3><p>${escapeHtml(packing_list).replace(/\n/g, "<br>")}</p>`
        : "";

      return sendEmail({
        to: email,
        subject: `Your Trip is in 2 Days — ${escapeHtml(program_name)}`,
        html: `<p>Hi ${escapeHtml(first_name)},</p>
               <p>Just a reminder that <strong>${escapeHtml(program_name)}</strong> starts on <strong>${date}</strong> — 2 days away!</p>
               ${itinerarySection}
               ${packingSection}
               <p>— The Odyssey Team</p>`
      }).catch(err => console.error(`Pre-trip reminder failed for ${email}:`, err));
    }));
  } catch (err) {
    console.error("Pre-trip reminder job failed:", err);
  }
});
