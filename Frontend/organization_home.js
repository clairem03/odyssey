document.addEventListener("DOMContentLoaded", async () => {
    await checkOrg();
    loadOrgPrograms();
});

async function loadOrgPrograms(){
     try{
        const response = await fetch("/programs/mine")
        const programs = await response.json();
        const reg_response = await fetch("/registrations/");
        const registrations = await reg_response.json();
        console.log(programs);
        console.log(registrations);

        trip_count=document.getElementById("trip-amount");
        trip_count.textContent = `${programs.length} trips currently listed`;
        let total_reg =0;
        org_program_container = document.getElementById("org-trips");
        programs.forEach(program=>{
            const card = document.createElement('div');
            card.classList.add("org-trip-row");

            //to see how many people are are registered for program
            const r_count = registrations.filter(reg => reg.program_id === program.program_id).length;
            total_reg += r_count;
            card.innerHTML = `
                <div>
                    <strong>${program.program_name}</strong>
                    <p>${formatDateRange(program.start_date, program.end_date)} · ${program.max_participants} capacity · ${r_count} registered</p>
                </div>

                <div>
                    <a class="btn" href= "trip_roster.html?id=${program.program_id}&name=${program.program_name}"">View Roster</a>
                    <a href="trip_detail.html?id=${program.program_id}" class="btn">Edit</a>
                </div>
                
            `
            org_program_container.appendChild(card);
        });
        registration_count=document.getElementById("registration-amount");
        registration_count.textContent = `${total_reg} students across all trips`;
     }catch (error) {
        console.error("Error loading programs:", error);
    }
    

}

function formatDateRange(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const startMonth = start.toLocaleString("default", { month: "long" });
    const endMonth = end.toLocaleString("default", { month: "long" });

    const startDay = start.getDate();
    const endDay = end.getDate();

    if (startMonth === endMonth) {
      if(startDay===endDay){
        return `${startMonth} ${startDay}`;
      }else{
        return `${startMonth} ${startDay}–${endDay}`;
      }
    } else {
        return `${startMonth} ${startDay} – ${endMonth} ${endDay}`;
    }
};
