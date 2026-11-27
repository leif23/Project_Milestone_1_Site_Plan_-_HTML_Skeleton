// ==========================================
// 1. DOM INTERACTION: Mobile nav toggle
// ==========================================
const navToggle = document.querySelector('.nav-toggle');
const mainNav = document.querySelector('#main-nav');

function setNav(open) {
    mainNav.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
}

navToggle.addEventListener('click', () => {
    setNav(!mainNav.classList.contains('open'));
});

// Close the menu with Escape (keyboard accessibility)
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mainNav.classList.contains('open')) {
        setNav(false);
        navToggle.focus();
    }
});

// Close the menu after clicking a link
document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => setNav(false));
});

// ==========================================
// 2. FORM VALIDATION
// ==========================================
const form = document.querySelector('.matrix-form');
const formStatus = document.querySelector('#form-status');

const fields = [
    { id: 'name', message: 'Please enter your name.' },
    { id: 'email', message: 'Please enter your email address.', invalidMessage: 'Please enter a valid email address.' },
    { id: 'message', message: 'Please enter a message.' },
];

function showError(input, text) {
    const error = document.querySelector('#' + input.id + '-error');
    error.textContent = text;
    input.setAttribute('aria-invalid', 'true');
}

function clearError(input) {
    const error = document.querySelector('#' + input.id + '-error');
    error.textContent = '';
    input.removeAttribute('aria-invalid');
}

// Returns true if the field is valid, otherwise shows an error and returns false
function validateField(field) {
    const input = document.querySelector('#' + field.id);
    const value = input.value.trim();

    if (value === '') {
        showError(input, field.message);
        return false;
    }
    if (field.id === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        showError(input, field.invalidMessage);
        return false;
    }
    clearError(input);
    return true;
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    formStatus.textContent = '';

    let firstInvalid = null;
    fields.forEach((field) => {
        const ok = validateField(field);
        if (!ok && !firstInvalid) {
            firstInvalid = document.querySelector('#' + field.id);
        }
    });

    if (firstInvalid) {
        firstInvalid.focus(); // moves keyboard users to the first problem
        return;
    }

    formStatus.textContent = '> TRANSMISSION_SENT: Thanks for reaching out!';
    form.reset();
});

// Clear the error as soon as the user corrects the field
fields.forEach((field) => {
    const input = document.querySelector('#' + field.id);
    input.addEventListener('input', () => {
        if (input.getAttribute('aria-invalid') === 'true') {
            validateField(field);
        }
    });
});

// ==========================================
// 3. API FETCH (bonus): GitHub profile card
// ==========================================
const githubCard = document.querySelector('#github-card');

async function loadGitHubProfile(username) {
    githubCard.textContent = '> Fetching GitHub profile...';

    try {
        const response = await fetch('https://api.github.com/users/' + username);
        if (!response.ok) {
            throw new Error('GitHub responded with status ' + response.status);
        }
        const data = await response.json();

        // Build the card with textContent (safe, no raw HTML injection)
        githubCard.textContent = '';

        const avatar = document.createElement('img');
        avatar.src = data.avatar_url;
        avatar.alt = 'GitHub avatar for ' + data.login;
        avatar.width = 80;
        avatar.height = 80;

        const info = document.createElement('div');

        const name = document.createElement('h3');
        name.textContent = data.name || data.login;

        const stats = document.createElement('p');
        stats.textContent = '> PUBLIC_REPOS: ' + data.public_repos + '  |  FOLLOWERS: ' + data.followers;

        const link = document.createElement('a');
        link.href = data.html_url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className = 'github-link';
        link.textContent = 'View GitHub Profile';

        info.append(name, stats, link);
        githubCard.append(avatar, info);
    } catch (error) {
        githubCard.textContent = '> ERROR: Could not load GitHub profile. Please try again later.';
        console.error(error);
    }
}

// ==========================================
// 4. ACTIVE NAV LINK (follows scroll + clicks)
// ==========================================
const navLinks = document.querySelectorAll('.nav-link');
const trackedSections = document.querySelectorAll('#home, #Project-node, #about, #contact');

function setActiveLink(id) {
    navLinks.forEach((link) => {
        const isActive = link.getAttribute('href') === '#' + id;
        link.classList.toggle('active', isActive);
        if (isActive) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

// Highlight the section that crosses the middle of the screen while scrolling
const sectionObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                setActiveLink(entry.target.id);
            }
        });
    },
    { rootMargin: '-40% 0px -55% 0px' }
);

trackedSections.forEach((section) => sectionObserver.observe(section));

// Highlight immediately when a link is clicked
navLinks.forEach((link) => {
    link.addEventListener('click', () => {
        setActiveLink(link.getAttribute('href').slice(1));
    });
});

loadGitHubProfile('leif23');