import { db } from "./script.js";

const emailInfo = document.getElementById("user-menu-info_stats_email");
const roleInfo = document.getElementById("user-menu-info_stats_role");
const uidInfo = document.getElementById("user-menu-info_stats_uid");
const statusInfo = document.getElementById("user-menu-info_stats_status");
const logoutButton = document.getElementById("logout-btn");

if(logoutButton){
    logoutButton.addEventListener("click", async () => {
        logoutUser();
    })
}
async function logoutUser(){
    const { error } = await db.auth.signOut();
    if (error) {
        console.error("ошибка:", error);
        return;
    }
    console.log("пользователь вышел");
    window.location.href = "index.html";
}


async function testSupabaseConnection() {

    const {data: {session}, error} = await db.auth.getSession();
    if(!session){
        window.location.href = "index.html";
        console.log("Пользователь не авторизован. Пожалуйста, войдите в систему.");
        statusInfo.textContent = "Вы не авторизованы, если вы видите это окно то перейдите на страницу авторизации.";
        return;
    }
    try {
        const userId = session.user.id;
        const { data, error } = await db.from('users').select('*').eq('id', userId).single();
        if (error) {
            console.error("Ошибка при подключении к Supabase:", error);
            return;
        }
        console.log("Подключение к Supabase успешно. Данные из таблицы Users:", data);
        emailInfo.textContent = "email: " +  data.email;
        uidInfo.textContent = "uid: " + data.id;
        roleInfo.textContent = "role: " + data.user_role;
        statusInfo.textContent = "status: Подключение к Supabase успешно.";
    } catch (err) {
        console.error("Произошла ошибка при тестировании подключения к Supabase:", err);
    }
}

testSupabaseConnection();