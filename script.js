
function getAds() {
  return JSON.parse(localStorage.getItem("greenMarketAds") || "[]");
}

function saveAds(ads) {
  localStorage.setItem("EscourtAds", JSON.stringify(ads));
}

function toggleMenu() {
  document.getElementById("menu")?.classList.toggle("show");
}

function logout() {
  localStorage.removeItem("EscortServiceUser");
  alert("You have been logged out.");
  location.href = "index.html";
}

function escapeHTML(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[char]);
}

function renderAds(list = getAds()) {
  const container = document.getElementById("adsList");
  if (!container) return;

  const empty = document.getElementById("emptyMessage");
  const now = new Date();

  const active = list.filter(ad =>
    !ad.expiry || new Date(ad.expiry) > now
  );

  const priority = { VIP: 3, MODERN: 2, SUPER: 1, FREE: 0 };

  active.sort((a, b) =>
    (priority[b.plan] || 0) - (priority[a.plan] || 0)
  );

  container.innerHTML = active.map(ad => `
    <article class="ad-card">
      <img src="${escapeHTML(ad.image || "https://placehold.co/400x500?text=Ad")}"
           alt="Listing photo">
      <div class="ad-details">
        <h3>${escapeHTML(ad.title)}</h3>
        <p>${escapeHTML(ad.description)}</p>
        <p>📍 ${escapeHTML(ad.location || "Location not given")}</p>
        <span class="tag">${escapeHTML(ad.category)}</span>
        <span class="tag">${escapeHTML(ad.plan || "FREE")}</span>
        <p>Contact: ${escapeHTML(ad.phone)}</p>
        <a class="view-btn" href="tel:${encodeURIComponent(ad.phone || "")}">
          Contact Advertiser
        </a>
      </div>
    </article>
  `).join("");

  if (empty) empty.hidden = active.length > 0;
}

function searchAds() {
  const query = (document.getElementById("searchInput")?.value || "")
    .trim().toLowerCase();

  const results = getAds().filter(ad =>
    [ad.title, ad.description, ad.category, ad.location]
      .join(" ").toLowerCase().includes(query)
  );

  renderAds(results);
}

function filterCategory(category) {
  if (category === "All") {
    renderAds();
    return;
  }

  renderAds(getAds().filter(ad => ad.category === category));
}

function previewPhoto(input) {
  const preview = document.getElementById("photoPreview");
  if (!preview) return;

  preview.innerHTML = "";
  const file = input.files?.[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Please select an image.");
    input.value = "";
    return;
  }

  if (file.size > 1500000) {
    alert("Please choose an image smaller than 1.5 MB for this demo.");
    input.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const img = document.createElement("img");
    img.src = reader.result;
    img.className = "preview-image";
    preview.appendChild(img);
  };
  reader.readAsDataURL(file);
}

function selectedPlan() {
  const selected = document.querySelector('input[name="plan"]:checked');
  if (!selected) return { plan: "FREE", months: 1, price: 0 };

  const [plan, months, price] = selected.value.split("|");
  return { plan, months: Number(months), price: Number(price) };
}

function postAd(event) {
  event.preventDefault();

  const user = JSON.parse(localStorage.getItem("greenMarketUser") || "null");
  if (!user) {
    alert("Please sign up or log in before posting an ad.");
    location.href = "login.html";
    return;
  }

  const form = event.target;
  const file = form.photo.files[0];

  const planInfo = selectedPlan();
  const expiry = new Date();
  expiry.setMonth(expiry.getMonth() + planInfo.months);

  const ad = {
    id: Date.now(),
    title: form.title.value.trim(),
    category: form.category.value,
    location: form.location.value.trim(),
    description: form.description.value.trim(),
    phone: form.phone.value.trim(),
    email: user.email,
    plan: planInfo.plan,
    price: planInfo.price,
    expiry: expiry.toISOString(),
    image: "",
    created: new Date().toISOString()
  };

  function finishPost(image) {
    ad.image = image;
    const ads = getAds();
    ads.push(ad);
    saveAds(ads);
    alert("Your ad has been saved in this browser demo.");
    location.href = "index.html";
  }

  if (file) {
    if (!file.type.startsWith("image/") || file.size > 1500000) {
      alert("Please select an image under 1.5 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => finishPost(reader.result);
    reader.readAsDataURL(file);
  } else {
    finishPost("");
  }
}

function signup(event) {
  event.preventDefault();

  const form = event.target;
  const name = form.name.value.trim();
  const email = form.email.value.trim().toLowerCase();
  const password = form.password.value;

  if (password.length < 6) {
    alert("Password must be at least 6 characters.");
    return;
  }

  const users = JSON.parse(localStorage.getItem("greenMarketUsers") || "[]");

  if (users.some(user => user.email === email)) {
    alert("This email is already registered. Please log in.");
    return;
  }

  users.push({ name, email, password });
  localStorage.setItem("greenMarketUsers", JSON.stringify(users));
  localStorage.setItem("greenMarketUser", JSON.stringify({ name, email }));

  alert("Demo account created successfully.");
  location.href = "index.html";
}

function login(event) {
  event.preventDefault();

  const form = event.target;
  const email = form.email.value.trim().toLowerCase();
  const password = form.password.value;
  const users = JSON.parse(localStorage.getItem("greenMarketUsers") || "[]");

  const user = users.find(u => u.email === email && u.password === password);

  if (!user) {
    alert("Incorrect email or password.");
    return;
  }

  localStorage.setItem("greenMarketUser",
    JSON.stringify({ name: user.name, email: user.email }));

  alert("Login successful.");
  location.href = "index.html";
}

function showMyAds() {
  const user = JSON.parse(localStorage.getItem("greenMarketUser") || "null");
  const output = document.getElementById("myAds");

  if (!output) return;

  if (!user) {
    output.innerHTML = '<p>Please <a href="login.html">log in</a> to see your ads.</p>';
    return;
  }

  const ads = getAds().filter(ad => ad.email === user.email);
  const now = new Date();

  output.innerHTML = `
    <h2>My Ads</h2>
    <p>Active Ads: ${ads.filter(a => new Date(a.expiry) > now).length}</p>
    <p>Expired Ads: ${ads.filter(a => new Date(a.expiry) <= now).length}</p>
    ${ads.map(ad => `
      <div class="dashboard-card">
        <h3>${escapeHTML(ad.title)}</h3>
        <p>Plan: ${escapeHTML(ad.plan)}</p>
        <p>Status: ${new Date(ad.expiry) > now ? "Active" : "Expired"}</p>
        <p>Expiry: ${new Date(ad.expiry).toLocaleDateString()}</p>
      </div>
    `).join("")}
  `;
}

document.addEventListener("DOMContentLoaded", () => {
  renderAds();
  showMyAds();
});
