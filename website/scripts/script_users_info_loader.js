import {db} from "./script.js";
import { userRole } from "./script-check-role.js";

const userTableInfo = document.getElementById("user-table-body");
const params = new URLSearchParams(window.location.search);

async function createUserTable() {
    const { data: { session }, error } = await db.auth.getSession();
    if (error || !session?.user) {
        console.error("Ошибка получения сессии:", error);
        return;
    }

    const userId = session.user.id;
    const { data, error: roleError } = await db.from("users").select("*").eq("id", userId).maybeSingle();
    if(userRole === "admin"){
        const { data: users, error: usersError } = await db.from("users").select("*");
        if (usersError) {
            console.error("Ошибка получения пользователей:", usersError);
            return;
        }
        //У нас будет фильтрация, а уже существующую html таблицу расстосовать нельзя.
        userTableInfo.innerHTML = "";
        let num = 0;
        users.forEach(user => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <tr>
                    <td>${num}</td>
                    <td>${user.id}</td>
                    <td>${user.email}</td>
                    <td>${user.user_role}</td>
                    <td>${user.created_at}</td>
                    <td class="user-table_redact"><button class="user-table_redact-btn">Редактировать</button></td>
                </tr>
            `;
            num++;
            userTableInfo.appendChild(row);
        })
        document.querySelectorAll(".user-table_redact-btn").forEach((e)=>{
                e.addEventListener("click", (event)=>{
                    //Получение строки по нажатой кнопке
                    const values = Array.from(e.closest("tr").querySelectorAll("td")).map((v)=>v.innerText);
                    console.log(values);
                    window.location.href = "user-edit.html?id="+values[1];
                })
            })
    }
}
if(userTableInfo){
    createUserTable();
}

async function loadUser() {
    const userId = params.get('id');
    const {data, error} = await db.from("users").select("*").eq("id", userId).maybeSingle();
     if (error) {
        console.error(error);
        return;
    }
    document.getElementById("ume_uid").textContent = "UID: " + data.id;
    document.getElementById("ume_role").textContent = "Роль: "+data.user_role;
    document.getElementById("ume_created_at").textContent = "Создан: "+data.created_at;
    document.getElementById("ume_email").textContent = "Почта: "+data.email;
}
if(document.querySelector("#ume_form")){
    loadUser();
    document.querySelector("#ume_form").addEventListener("submit", async (e)=>{
        e.preventDefault();
        const newRole = document.getElementById("ume_newRole").value;
        console.log(newRole);
        const { data, error } = await db.from("users").update({user_role: newRole}).eq("id", params.get('id'));
        if(error){
            console.error(error);
            return;
        }
        else{
            console.log("Обновлено успешно");
        }
    })
}
if(document.querySelector("#ume_task-system")){
    document.querySelector("#ume_task-system").addEventListener("submit", async (e)=>{
        e.preventDefault();
        const title = document.getElementById("ume_task-system_title").value;
        const description = document.getElementById("ume_task-system_desc").value;
        const { data, error } = await db.from("user_tasks").insert({user_id: params.get('id'), task_title: title, task_desc: description, task_status: "Незавершенно"});
        if(error){
            console.error(error);
            return;
        }
        else{
            console.log("Добавлено успешно");
        }
    })
}
//Заметка на будущее.
//Как делать систему прикрепления заданий на пользователя:
//1. Отдельная таблица с заданиями, у каждого задания айди пользователя
//2. Посылаем запрос, задание с айди пользователя
//3. Пользователя открывает панель задания
//4. Делается запрос, фильтруется по айди сессии
//5. Грузит ВСЕ
//6. Пользователь может изменять статус задания
//7. Админ может смотреть ВСЕ задания, также менять статус и принимать их