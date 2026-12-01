import {db} from "./script.js";
import { userRole } from "./script-check-role.js";
const params = new URLSearchParams(window.location.search);

let taskBoard;
const baseTaskFiller = `
            <h2>Завершенные задания</h2>
            <div class="task-board_done task-board_column"></div>
            <h2>Обновленные задания</h2>
            <div class="task-board_updated task-board_column"></div>
            <h2>Задания без вердикта</h2>
            <div class="task-board_verdictless task-board_column"></div>
            <h2>Незавершенные задания</h2>
            <div class="task-board_undone task-board_column"></div>
            <h2>Отправленные на проверку задания</h2>
            <div class="task-board_sent task-board_column"></div>
            <h2>В работе</h2>
            <div class="task-board_working task-board_column"></div>
            <h2>Отклоненные задания</h2>
            <div class="task-board_declined task-board_column"></div>`
            
if(document.querySelector(".task-board")){
    taskBoard = document.querySelector(".task-board");
    loadTasksOnMain();
}
if(document.querySelector("#task-editor")){
    console.log("Выполнена функция")
    loadTaskEditor()
}

async function loadTasksOnMain() {
    const { data: { session }, error } = await db.auth.getSession();
    if (error || !session?.user) {
        console.error("Ошибка получения сессии:", error);
        return;
    }
    console.log("Выполнена функция")
    const userId = session.user.id;
    if(userRole === "worker"){
        const {data: tasks, error: tasksError} = await db.from("user_tasks").select("*").eq("user_id", userId);
        if(tasksError){
            console.error(tasksError);
            return;
        }
        taskBoard.innerHTML = "";
        taskBoard.innerHTML += baseTaskFiller;
        const tasksDone = taskBoard.querySelector(".task-board_done");
        const tasksUpdated = taskBoard.querySelector(".task-board_updated");
        const tasksVerdictless = taskBoard.querySelector(".task-board_verdictless");
        const tasksUndone = taskBoard.querySelector(".task-board_undone");
        const tasksSent = taskBoard.querySelector(".task-board_sent");
        const tasksWorking = taskBoard.querySelector(".task-board_working");
        const tasksDeclined = taskBoard.querySelector(".task-board_declined");
        const allTasksCategory = taskBoard.querySelectorAll(".task-board_column");
        for(const task of tasks){
            const con = document.createElement("div");
            con.classList.add("task-board_task")
            con.innerHTML = `
                <h3>${task.id}.${task.task_title}</h3>
                <p>${task.created_at}</p><br>
                <p>${task.task_desc}</p><br>
                <p>${task.task_status}</p>
                <div class="task-board_task_files">
                    <label for="fileInput" class="task-board_task_files_upload">Выбрать файлы</label>
                    <input type="file" class="fileInput" multiple accept=".txt,.pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.svg,.ppt,.pptx"/>
                    <label>Файлы:</label><br>
                </div>`
            con.innerHTML+=`
                <div>
                    <p>Изменить статус: </p>
                    <select id="task-board_task_statuses">
                        <option value="Не принят">Не принят</option>
                        <option value="В работе">В работе</option>
                        <option value="Отправлено на проверку">Отправлено на проверку</option>
                    </select>
                </div>`

            const fileCon = con.querySelector(".task-board_task_files")
            await loadTaskFile(task.id, fileCon);

            if(task.task_comment){
                con.innerHTML+=`<p>Комментарий: <br> ${task.task_comment}</p>`
            }
            if(task.task_verdict){
                con.innerHTML+=`<p>Вердикт: ${task.task_verdict}</p>`
            }
            con.innerHTML+=`<button class="task-board_task_confirm">Обновить</button>`
            
            
            con.classList.add("task-board_task")
            if(task.task_status === "Незавершенно" || task.task_status === "Не принят")
                con.classList.add("taskNotDone")
            if(task.task_status === "Отправлено на проверку")
                con.classList.add("taskPreparing")
            if(task.task_verdict === "выполнено"){
                con.classList.add("taskDone")
            }

            con.querySelector(".fileInput").addEventListener('change', async (event)=>{
                await uploadTaskFiles(event.target.files, task.id, task.user_id)
                event.target.value = "";
            })
            if(task.task_verdict === "выполнено")
                tasksDone.append(con.cloneNode(true));
            else if(task.task_verdict === "обновлено")
                tasksUpdated.append(con.cloneNode(true));
            else if(task.task_verdict === "отсутствует")
                tasksVerdictless.append(con.cloneNode(true));

            if(task.task_status === "Незавершенно")
                tasksUndone.append(con.cloneNode(true));
            else if(task.task_status === "Отправлено на проверку")
                tasksSent.append(con.cloneNode(true));
            else if(task.task_status === "В работе")
                tasksWorking.append(con.cloneNode(true));
            else if(task.task_status === "Не принят")
                tasksDeclined.append(con.cloneNode(true));

        };
        allTasksCategory.forEach(category => {
            if(category.children.length === 0){
                category.innerHTML = `<h2 class="task-board_notask">Нет заданий</h2>`
            }
        });
        if(tasks.length === 0){
            taskBoard.innerHTML = `<h2>На вас не назначено каких либо заданий</h2>`
        }
    }

    if(userRole === "admin"){
        const {data: tasks, error: tasksError} = await db.from("user_tasks").select("*");
        const {data: users, error: usersError} = await db.from("users").select("*");
        if(tasksError){
            console.error(tasksError);
            return;
        }
        taskBoard.innerHTML = "";
        taskBoard.innerHTML += baseTaskFiller;
        const tasksDone = taskBoard.querySelector(".task-board_done");
        const tasksUpdated = taskBoard.querySelector(".task-board_updated");
        const tasksVerdictless = taskBoard.querySelector(".task-board_verdictless");
        const tasksUndone = taskBoard.querySelector(".task-board_undone");
        const tasksSent = taskBoard.querySelector(".task-board_sent");
        const tasksWorking = taskBoard.querySelector(".task-board_working");
        const tasksDeclined = taskBoard.querySelector(".task-board_declined");
        const allTasksCategory = taskBoard.querySelectorAll(".task-board_column");
        for(const task of tasks){
            const tasksUser = users.find(user => user.id === task.user_id);
            const con = document.createElement("div");
            con.classList.add("task-board_task")
            if(task.task_status === "Незавершенно" || task.task_status === "Не принят")
                con.classList.add("taskNotDone")
            if(task.task_status === "Отправлено на проверку")
                con.classList.add("taskPreparing")
            if(task.task_verdict === "выполнено"){
                con.classList.add("taskDone")
            }

            con.innerHTML = `
                <h3>${task.id}.${task.task_title}</h3>
                <h4>Записано на ${tasksUser.email}</h4>
                <p>${task.created_at}</p><br>
                <p>${task.task_desc}</p><br>
                <p>Статус: ${task.task_status}</p>
                <p>Вердикт: ${task.task_verdict}</p>
                <div class="task-board_task_files"></div>
                <button class="task-board_task_redact">Редактировать</button>`

            const fileCon = con.querySelector(".task-board_task_files")
            await loadTaskFile(task.id, fileCon); 
            if(task.task_verdict === "выполнено")
                tasksDone.append(con.cloneNode(true));
            else if(task.task_verdict === "обновлено")
                tasksUpdated.append(con.cloneNode(true));
            else if(task.task_verdict === "отсутствует")
                tasksVerdictless.append(con.cloneNode(true));

            if(task.task_status === "Незавершенно")
                tasksUndone.append(con.cloneNode(true));
            else if(task.task_status === "Отправлено на проверку")
                tasksSent.append(con.cloneNode(true));
            else if(task.task_status === "В работе")
                tasksWorking.append(con.cloneNode(true));
            else if(task.task_status === "Не принят")
                tasksDeclined.append(con.cloneNode(true));
        };
        allTasksCategory.forEach(category => {
            if(category.children.length === 0){
                category.innerHTML = `<h2 class="task-board_notask">Нет заданий</h2>`
            }
        });
    }


    const confirmBtns = document.querySelectorAll(".task-board_task_confirm");
    confirmBtns.forEach(btn => {
        btn.addEventListener('click', async () => {
            const taskId = btn.parentElement.querySelector("h3").textContent.split(".")[0];
            const taskStatus = btn.parentElement.querySelector("#task-board_task_statuses").value;
            const {error} = await db.from("user_tasks").update({task_status: taskStatus}).eq("id", taskId);
            if(error){
                console.error(error);
                return;
            }
            location.reload();
        })
    })
    const redactBtns = document.querySelectorAll(".task-board_task_redact");
    redactBtns.forEach(btn => {
        btn.addEventListener('click', async () => {
            const taskId = btn.parentElement.querySelector("h3").textContent.split(".")[0];
            window.location.href = `users-tasks_edit.html?task_id=${taskId}`;
            if(error){
                console.error(error);
                return;
            }
        })
    })
}

async function loadTaskEditor(){
    const taskId = params.get('task_id');
    console.log(taskId);
    const {data: task, error: taskError} = await db.from("user_tasks").select("*").eq("id", taskId).maybeSingle();
    console.log(task);
    if(taskError){
        console.error(taskError);
        return;
    }

    document.getElementById("uts_task-system_title").value = task.task_title;
    document.getElementById("uts_task-system_desc").value = task.task_desc;
    document.querySelector("#task-editor").addEventListener("submit", async (event) => {
        event.preventDefault();
        const action = event.submitter.value;
        if(action === "save"){
            const taskTitle = document.getElementById("uts_task-system_title").value
            const taskDesc = document.getElementById("uts_task-system_desc").value
            const taskVerdict = document.getElementById("uts_task-system_verdict").value
            const taskComment = document.getElementById("uts_task-system_comment").value
            const { data, error } = await db.from("user_tasks").update({task_title: taskTitle, task_desc: taskDesc, task_verdict: taskVerdict, task_comment: taskComment}).eq("id", taskId);
            if(error){
                console.error(error);
                return;
            }
            else{
                console.log("Обновлено успешно");
            }
        }
        else if(action === "delete"){
            if(confirm("Вы действительно хотите удалить задание?")){
                console.log("Удалено");
                db.from("user_tasks").delete().eq("id", taskId);
            }
            else{
                return;
            }
        }
    })
}

async function uploadTaskFiles(files, taskId, taskUploader){
    for(const file of files){
        const fileExtension = file.name.split('.').pop();
        const filePath = `${taskId}/${crypto.randomUUID()}-${fileExtension}`;
        const {data, error} = await db.storage.from('task_documents').upload(filePath, file);
        if(error){
            console.error(error)
            return;
        }
        const {error: dbErr} = await db.from("task_files")
            .insert({file_name: file.name, 
                    file_path: data.path, 
                    file_type: file.type, 
                    task_id: taskId, 
                    file_uploader: taskUploader})
        if (dbErr) {
            console.error(dbErr);
        }
        console.log("Отправлено");
    }
}

async function loadTaskFile(taskId, fileCon){
    const {data: taskFiles, error} = await db.storage.from("task_documents").list(`${taskId}`)
    if(error){
        console.log(error)
    }

    if(taskFiles){
        for(const file of taskFiles){
            const filePath = `${taskId}/${file.name}`
            console.log(filePath);
            const {data, error} = await db.storage.from("task_documents").createSignedUrl(filePath, 3600, {download: true});
            if(error){
                console.log("199", error);
                continue;
            }
            const link = document.createElement('a');
            link.href = data.signedUrl;
            link.textContent = `${file.name}`;
            link.download = `${file.name}`
            fileCon.appendChild(link); fileCon.appendChild(document.createElement("br")); 
        }
    }
}