
// Display messages when buttons are clicked
function showMessage(message) {
    alert(message);
}

// Mobile navigation menu
function toggleMenu() {
    const nav = document.querySelector(".nav-links");

    nav.classList.toggle("show");
}

// Close menu after clicking a navigation link
document.querySelectorAll(".nav-links a").forEach(function(link) {

    link.addEventListener("click", function() {

        document.querySelector(".nav-links").classList.remove("show");

    });

});

// Check frontend status
console.log("FOUNDLY frontend is running successfully!");
