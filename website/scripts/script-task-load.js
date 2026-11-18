import {db} from "./script.js";
import { userRole } from "./script-check-role.js";
const params = new URLSearchParams(window.location.search);

let taskBoard;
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
        tasks.forEach(task => {
            const con = document.createElement("div");
            con.classList.add("task-board_task")
            con.innerHTML = `
                <h3>${task.id}.${task.task_title}</h3>
                <p>${task.created_at}</p><br>
                <p>${task.task_desc}</p><br>
                <p>${task.task_status}</p>`
            con.innerHTML+=`
                <div>
                    <p>Изменить статус: </p>
                    <select id="task-board_task_statuses">
                        <option value="Не принят">Не принят</option>
                        <option value="В работе">В работе</option>
                        <option value="Отправлено на проверку">Отправлено на проверку</option>
                    </select>
                </div>`
            if(task.task_comment){
                con.innerHTML+=`<p>Комментарий: <br> ${task.task_comment}</p>`
            }
            if(task.task_verdict){
                con.innerHTML+=`<p>Вердикт: ${task.task_verdict}</p>`
            }
            con.innerHTML+=`<button class="task-board_task_confirm">Обновить</button>`
            taskBoard.append(con);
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
        tasks.forEach(task => {
            const tasksUser = users.find(user => user.id === task.user_id);
            const con = document.createElement("div");
            con.classList.add("task-board_task")
            con.innerHTML = `
                <h3>${task.id}.${task.task_title}</h3>
                <h4>Записано на ${tasksUser.email}</h4>
                <p>${task.created_at}</p><br>
                <p>${task.task_desc}</p><br>
                <p>${task.task_status}</p>
                <button class="task-board_task_redact">Редактировать</button>`
            taskBoard.append(con);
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