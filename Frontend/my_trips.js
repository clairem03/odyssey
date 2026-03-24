const userId = localStorage.getItem("userId");

console.log("User ID:", userId);


document.addEventListener("DOMContentLoaded", () => {
    loadMyRegistrations();
});

async function loadMyRegistrations(){
    try{ 
        const response = await fetch("http://sddec26-08.ece.iastate.edu:3001/registrations");
        const registrations = await response.json();
        const prog_response = await fetch("http://sddec26-08.ece.iastate.edu:3001/programs");
        const programs = await prog_response.json();
       
        console.log(registrations);
        console.log(programs);

        const subtitle = document.getElementById("my-trips-sub");

        let my_trips=0;
        

        const trip_grid = document.getElementById("my-trip-grid");

        /*add programs*/
        registrations.forEach(registration=>{
            const r_pid = registration.program_id;
            const r_user = registration.user_id;
            console.log(r_pid);
        

            programs.forEach(prog => {
               const pid = prog.program_id;
                
                if (Number(pid) === Number(r_pid) && Number(userId) === Number(r_user)) {
                    const card = document.createElement('article');
                    card.classList.add("trip-card");

                    const startDate = new Date(prog.start_date);
                    const endDate = new Date(prog.end_date);
                    const diffTime = endDate - startDate; // milliseconds
                    const diffDays = diffTime / (1000 * 60 * 60 * 24);

                    const r_count = registrations.filter(reg => reg.program_id === prog.program_id).length;

                    let status = "Upcoming";
                    let class_pill = "pill-open";
                    let button_text = "View Trip"
                    const today = new Date();
                    if(today>startDate){
                        status = "Past";
                        class_pill = "pill-full";
                        button_text = "View Summary"
                    }
                    const fill_width = (r_count/prog.max_participants)*100;
                    card.innerHTML = `
                        <div class="trip-image">Image</div>
                        <div class="trip-body">
                            <span class="pill ${class_pill}">${status}</span>

                            <h2 class="trip-title">${prog.program_name}</h2>
                            <p class="trip-meta">${diffDays+1} ${prog.description}</p>

                            <p class="trip-spots">Spots: ${r_count} / ${prog.max_participants}</p>

                            <div class="progress-track">
                                <div class="progress-fill" style="width: ${fill_width}%"></div>
                            </div>

                            <div class="trip-footer">
                                <span class="trip-price">$30 / person</span>
                                <button class="btn btn-primary" >${button_text}</button>
                            </div>
                        </div>
                    `
                    const button = card.querySelector("button");

                    button.addEventListener("click", () => {
                        window.location.href = `trip_homepage.html?id=${pid}`;
                    });

                    my_trips++;
                    trip_grid.appendChild(card);
                    
                }
            });
            
            subtitle.innerHTML = `${my_trips} ${my_trips === 1 ? "trip" : "trips"} scheduled`;



        });
    
    } catch (error) {
        console.error("Error loading programs:", error);
    }
}