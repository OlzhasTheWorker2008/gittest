//Проверка ролей. В случае несовпадение с ролью:
//1 - при загрузке самой страницы, элемент не показывается на странице.
//2 - ссылка на страницу перенаправляет на главную страницу.

import { db } from "./script.js";
const userRole = await getUserRole();
export { userRole };

async function getUserRole() {
    const { data: { session }, error } = await db.auth.getSession();
    if (error || !session?.user) {
        return "guest";
    }

    const userId = session.user.id;
    const { data, error: roleError } = await db.from("users").select("user_role").eq("id", userId).maybeSingle();

    if (roleError || !data) {
        console.error("Ошибка получения роли:", roleError);
        return "guest";
    }
    return data.user_role;
}
async function removeHigherElements(){
    if(userRole !== "admin"){
        //Подобных проверок будет для каждой роли, в случае отсутствия роли у юзера ему уберет элемент с сайта. В осном это бокавая панель
        const elementsToHide = document.querySelectorAll(".forAdmin");
        elementsToHide.forEach(element => {
            element.style.display = "none";
        });
    }
}
removeHigherElements();

function checkPageAccess(userRole, requiredRoles) {
    if (!requiredRoles.includes(userRole)) {
        window.location.replace("logged.html");
        return false;
    }

    return true;
}

// Инициализация
async function init() {
    const userRole = await getUserRole();

    removeHigherElements();

    const currentPage = location.pathname.split("/").pop();

    const pagePermissions = {
        "user-table.html": ["admin"],
        "logged.html": ["admin", "worker", "guest"],
        "user-edit.html": ["admin"],
        "user-tasks.html": ["admin", "worker"],
        "users-tasks_edit.html": ["admin"]
    };

    const requiredRoles = pagePermissions[currentPage];
    console.log("Текущая роль пользователя:", userRole);
    console.log("Требуемые роли для текущей страницы:", requiredRoles);
    if (!requiredRoles) {
        window.location.replace("logged.html");
        return;
    }

    if (!checkPageAccess(userRole, requiredRoles)) {
        return;
    }

    // Обработчики кнопок
    const sidebtnUsersTable = document.getElementById("side-menu_users-table");
    const sidebtnProfile = document.getElementById("side-menu_profile");
    const sideBtnUserTasks = document.getElementById("side-menu_user-tasks");

    if (sidebtnProfile) {
        sidebtnProfile.addEventListener("click", () => {
            window.location.href = "logged.html";
        });
    }
    if (sidebtnUsersTable) {
        sidebtnUsersTable.addEventListener("click", () => {
            window.location.href = "user-table.html";
        });
    }
    if (sideBtnUserTasks) {
        sideBtnUserTasks.addEventListener("click", () => {
            window.location.href = "user-tasks.html";
        });
    }
}
init();