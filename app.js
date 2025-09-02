// ========== CONFIG ==========
const apiKey = "2dae5d8623eaf0acd8a830e7f409b282"; // <- your API key
// ============================

const searchBtn = document.getElementById("searchBtn");
const locBtn = document.getElementById("locBtn");
const cityInput = document.getElementById("city");
const resultDiv = document.getElementById("result");
const ctx = document.getElementById("forecastChart").getContext("2d");
let chart; // Chart instance

searchBtn.addEventListener("click", () => {
  const city = cityInput.value.trim();
  if (!city) {
    showMessage("Please enter a city name.");
    return;
  }
  fetchWeatherByCity(city);
  fetchForecastByCity(city);
});

locBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showMessage("Geolocation not supported by your browser.");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      const { latitude: lat, longitude: lon } = pos.coords;
      fetchWeatherByCoords(lat, lon);
      fetchForecastByCoords(lat, lon);
    },
    () => showMessage("Unable to retrieve your location.")
  );
});

function showMessage(msg) {
  resultDiv.innerHTML = `<p>${msg}</p>`;
}

// ---------- Current weather (city) ----------
async function fetchWeatherByCity(city) {
  const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
  await fetchWeather(url);
}

// ---------- Current weather (coords) ----------
async function fetchWeatherByCoords(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
  await fetchWeather(url);
}

// Fetch and display current weather
async function fetchWeather(url) {
  try {
    const resp = await fetch(url);
    const data = await resp.json();

    if (resp.status === 401 || data.cod === 401) {
      showMessage("Invalid API key. Check email confirmation or API key.");
      console.error(data);
      return;
    }

    if (resp.status === 404 || data.cod === "404") {
      showMessage("City not found. Try a different name.");
      return;
    }

    if (!resp.ok) {
      showMessage("Error fetching data!");
      console.error(data);
      return;
    }

    // display
    resultDiv.innerHTML = `
      <div>
        <h2 style="margin:0">${data.name}, ${data.sys.country}</h2>
        <p style="margin:6px 0">🌡️ ${data.main.temp} °C &nbsp; | &nbsp; 💧 ${data.main.humidity}%</p>
        <p style="margin:0">🌬️ ${data.wind.speed} m/s &nbsp; | &nbsp; ☁️ ${data.weather[0].description}</p>
      </div>
    `;
  } catch (err) {
    showMessage("⚠️ Error fetching data!");
    console.error("Fetch weather error:", err);
  }
}

// ---------- Forecast by city ----------
async function fetchForecastByCity(city) {
  const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
  await fetchForecast(url);
}

// ---------- Forecast by coords ----------
async function fetchForecastByCoords(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
  await fetchForecast(url);
}

// Process forecast and draw chart
async function fetchForecast(url) {
  try {
    const resp = await fetch(url);
    const data = await resp.json();

    if (resp.status === 401 || data.cod === 401) {
      console.error(data);
      return;
    }
    if (!resp.ok) {
      console.error("Forecast fetch failed", data);
      return;
    }

    // group temps by date
    const daily = {};
    data.list.forEach(entry => {
      const date = entry.dt_txt.split(" ")[0];
      if (!daily[date]) daily[date] = [];
      daily[date].push(entry.main.temp);
    });

    const labels = Object.keys(daily).slice(0, 5);
    const temps = labels.map(d => {
      const arr = daily[d];
      const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
      return Number(avg.toFixed(1));
    });

    drawChart(labels, temps);
  } catch (err) {
    console.error("Fetch forecast error:", err);
  }
}

function drawChart(labels, temps) {
  if (chart) chart.destroy();

  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Avg Temp (°C)",
        data: temps,
        borderColor: "blue",
        backgroundColor: "rgba(173, 216, 230, 0.4)",
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: true } },
      scales: {
        y: { beginAtZero: false }
      }
    }
  });
}
