// ==========================================
// 1. DOM INTERACTION: Mobile nav toggle
// ==========================================
const navToggle = document.querySelector('.nav-toggle');
const navClose = document.querySelector('.nav-close');
const navBackdrop = document.querySelector('.nav-backdrop');
const mainNav = document.querySelector('#main-nav');
const mobileQuery = window.matchMedia('(max-width: 700px)');

// Opens or closes the mobile sidebar (CSS does the sliding)
function setNav(open) {
    mainNav.classList.toggle('open', open);
    navBackdrop.classList.toggle('show', open);
    document.body.classList.toggle('nav-open', open); // stops the page scrolling behind the sidebar
    navToggle.setAttribute('aria-expanded', String(open));
}

navToggle.addEventListener('click', () => {
    setNav(true);
    navClose.focus(); // keyboard users land inside the sidebar
});

navClose.addEventListener('click', () => {
    setNav(false);
    navToggle.focus();
});

// Clicking the dark area outside the sidebar closes it
navBackdrop.addEventListener('click', () => setNav(false));

// Keyboard: Escape closes the sidebar, and Tab stays inside it while it is open
document.addEventListener('keydown', (e) => {
    if (!mainNav.classList.contains('open')) return;

    if (e.key === 'Escape') {
        setNav(false);
        navToggle.focus();
        return;
    }

    if (e.key === 'Tab') {
        const items = mainNav.querySelectorAll('a, button');
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    }
});

// On phones the GitHub profile lives at the top of the sidebar; on larger screens it sits in the header
const navProfile = document.querySelector('#github-card');
const logoArea = document.querySelector('.logo');

function placeProfile(isMobile) {
    if (isMobile) {
        mainNav.insertBefore(navProfile, mainNav.querySelector('ul'));
    } else {
        logoArea.append(navProfile);
    }
}

placeProfile(mobileQuery.matches);

// If the window crosses the phone breakpoint, move the profile and reset the sidebar
mobileQuery.addEventListener('change', (e) => {
    if (!e.matches) setNav(false);
    placeProfile(e.matches);
});

// Close the menu after clicking a link
document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => setNav(false));
});

// ==========================================
// 2. API FETCH: GitHub profile card
//    (runs before the form code so a page without a form can never block it)
// ==========================================
const githubCard = document.querySelector('#github-card');

async function loadGitHubProfile(username) {
    githubCard.textContent = '> loading...';

    try {
        const response = await fetch('https://api.github.com/users/' + username);
        if (!response.ok) {
            throw new Error('GitHub responded with status ' + response.status);
        }
        const data = await response.json();

        // Build the compact header card with textContent (safe, no raw HTML injection)
        githubCard.textContent = '';

        const avatar = document.createElement('img');
        avatar.src = data.avatar_url;
        avatar.alt = '';
        avatar.width = 36;
        avatar.height = 36;

        const link = document.createElement('a');
        link.href = data.html_url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className = 'github-name';
        link.textContent = data.login;
        link.setAttribute('aria-label', 'GitHub profile for ' + (data.name || data.login) + ', ' + data.public_repos + ' public repositories');

        const stats = document.createElement('span');
        stats.className = 'github-stats';
        stats.textContent = data.public_repos + ' repos';

        githubCard.append(avatar, link, stats);
    } catch (error) {
        // Error handling: fall back to a plain link so the header never looks broken
        githubCard.textContent = '';
        const fallback = document.createElement('a');
        fallback.href = 'https://github.com/' + username;
        fallback.target = '_blank';
        fallback.rel = 'noopener noreferrer';
        fallback.className = 'github-name';
        fallback.textContent = username;
        githubCard.append(fallback);
        console.error(error);
    }
}

loadGitHubProfile('leif23');

// ==========================================
// 3. FORM VALIDATION (only on pages that have the form)
// ==========================================
const form = document.querySelector('.matrix-form');

if (form) {
    const formStatus = document.querySelector('#form-status');

    // Paste your Formspree form URL here, for example: 'https://formspree.io/f/abcdwxyz'
    // While it still says YOUR_FORM_ID, nothing is emailed (the form only shows the message).
    const FORM_ENDPOINT = 'https://formspree.io/f/YOUR_FORM_ID';

    const fields = [
        { id: 'name', message: 'Please enter your name.' },
        { id: 'email', message: 'Please enter your email address.', invalidMessage: 'Please enter a valid email address.' },
        { id: 'subject', message: 'Please enter a subject.' },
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

    form.addEventListener('submit', async (e) => {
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

        // Not connected yet: keep the old demo behavior so nothing looks broken
        if (FORM_ENDPOINT.includes('YOUR_FORM_ID')) {
            console.warn('Contact form is not connected to an email service yet.');
            formStatus.textContent = '> TRANSMISSION_SENT: Thanks for reaching out!';
            form.reset();
            return;
        }

        // Send the message to Formspree, which emails it to you
        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        formStatus.textContent = '> Sending...';

        try {
            const response = await fetch(FORM_ENDPOINT, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' },
            });
            if (!response.ok) {
                throw new Error('Form service responded with status ' + response.status);
            }
            formStatus.textContent = '> TRANSMISSION_SENT: Thanks for reaching out!';
            form.reset();
        } catch (error) {
            formStatus.textContent = '> ERROR: Message could not be sent. Please try again later.';
            console.error(error);
        } finally {
            submitButton.disabled = false;
        }
    });

    // Clear the error automatically as soon as the user starts correcting the field
    fields.forEach((field) => {
        const input = document.querySelector('#' + field.id);
        input.addEventListener('input', () => {
            if (input.getAttribute('aria-invalid') === 'true') {
                clearError(input);
            }
        });

        // Re-check the format when the user leaves the field
        input.addEventListener('blur', () => {
            if (input.value.trim() !== '') {
                validateField(field);
            }
        });
    });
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


