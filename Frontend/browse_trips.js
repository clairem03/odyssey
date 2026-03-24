const params = new URLSearchParams(window.location.search);
const userId = params.get("user_id");

console.log("User ID:", userId);

document.addEventListener("DOMContentLoaded", () => {
    loadPrograms();
});

async function loadPrograms(){
    try{
        const response = await fetch("http://sddec26-08.ece.iastate.edu:3001/programs");
        const programs = await response.json();
        const reg_response = await fetch("http://sddec26-08.ece.iastate.edu:3001/registrations");
        const registrations = await reg_response.json();
        console.log(programs);
        console.log(registrations);

        const subtitle = document.getElementById("browse-trips-sub");

        let available_trips=0;
        

        const trip_grid = document.getElementById("trip-grid");

        /*add programs*/
        programs.forEach(program=>{
            const pid = program.program_id;
            console.log(pid);
            let userReg = false;

            registrations.forEach(reg => {
                const r_pid = reg.program_id;
                const r_user = reg.user_id;
                
                if (Number(pid) === Number(r_pid) && Number(userId) === Number(r_user)) {
                    userReg = true;
                    console.log(userReg);
                }
            });
           
           
                const card = document.createElement('article');
                card.classList.add("trip-card");

                const startDate = new Date(program.start_date);
                const endDate = new Date(program.end_date);
                const diffTime = endDate - startDate; // milliseconds
                const diffDays = diffTime / (1000 * 60 * 60 * 24);

                const r_count = registrations.filter(reg => reg.program_id === program.program_id).length;

                let status = "open";
                if(r_count===program.max_participants){
                    status = "closed";
                }

                const fill_width = (r_count/program.max_participants)*100;
                card.innerHTML = `
                    <div class="trip-image">Image</div>
                    <div class="trip-body">
                        <span class="pill pill-open">${status}</span>

                        <h2 class="trip-title">${program.program_name}</h2>
                        <p class="trip-meta">${diffDays+1} ${program.description}</p>

                        <p class="trip-spots">Spots: ${r_count} / ${program.max_participants}</p>

                        <div class="progress-track">
                            <div class="progress-fill" style="width: ${fill_width}%"></div>
                        </div>

                        <div class="trip-footer">
                            <span class="trip-price">$30 / person</span>
                            <button class="btn btn-primary" >Register</button>
                        </div>
                    </div>
                `

            const button = card.querySelector("button");

            button.addEventListener("click", () => {
                window.location.href = `trip_homepage_register.html?id=${pid}`;
            });

            if (!userReg){
                available_trips++;
                trip_grid.appendChild(card);
            }
            
            



        });

        subtitle.innerHTML = `Spring 2026 · ${available_trips} ${available_trips === 1 ? "trip" : "trips"} available`;
        

        /*add subtitle
        const subtitle = document.createElement('p');
        subtitle.classList.add("page-subtitle");
        subtitle.innerHtml = 'Spring 2026 . 8 trips available'
        container.appendChild(subtitle);*/  
    
    } catch (error) {
        console.error("Error loading programs:", error);
    }
}