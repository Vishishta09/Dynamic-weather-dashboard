//javascript
// DOM Elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const locationBtn = document.getElementById('location-btn');
const tempToggle = document.getElementById('temp-toggle');
const backgroundEffects = document.getElementById('background-effects');
const forecastContainer = document.querySelector('#forecast .grid');

// Weather data
let currentWeather = {};
let forecastWeather = [];
let isCelsius = true;
let map; // this will hold the Leaflet map


// API Key - Replace with your actual OpenWeatherMap API key
const API_KEY = '8c39e1f2dd4b568aea5e9afff20598dd';

// Initialize the app
function init() {
    // Load last searched city from localStorage
    const lastCity = localStorage.getItem('lastCity') || 'New York';
    cityInput.value = lastCity;
    getWeatherData(lastCity);
    
    // Set up event listeners
    searchBtn.addEventListener('click', () => getWeatherData(cityInput.value));
    locationBtn.addEventListener('click', getLocationWeather);
    tempToggle.addEventListener('click', toggleTemperatureUnit);
    
    // Update time every second
    setInterval(updateDateTime, 1000);
    
    // Initialize feather icons
    feather.replace();
}

// Fetch weather data from OpenWeatherMap API
async function getWeatherData(city) {
    try {
        // Show loading state
        document.getElementById('current-weather').classList.add('opacity-50');
        
        // Fetch current weather
        const currentResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`
        );
        
        if (!currentResponse.ok) {
            throw new Error('City not found');
        }
        
        currentWeather = await currentResponse.json();
        
        // Fetch 5-day forecast
        const forecastResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${API_KEY}&units=metric`
        );
        
        forecastWeather = await forecastResponse.json();
        
        // Save to localStorage
        localStorage.setItem('lastCity', city);
        
        // Update UI
        updateCurrentWeather();
        updateForecast();
        updateBackground();
        updateMap(currentWeather.coord.lat, currentWeather.coord.lon);
        
        // Remove loading state
        document.getElementById('current-weather').classList.remove('opacity-50');
        
    } catch (error) {
        alert(error.message);
        document.getElementById('current-weather').classList.remove('opacity-50');
    }
}

// Get weather for user's current location
function getLocationWeather() {
    const locationBtnIcon = document.querySelector('#location-btn i');

    if (!navigator.geolocation) {
        alert('Geolocation is not supported by your browser.');
        return;
    }

    const successCallback = async (position) => {
        const { latitude, longitude } = position.coords;

        try {
            // Fetch current weather
            const currentResponse = await fetch(
                `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric`
            );
            currentWeather = await currentResponse.json();

            // Fetch 5-day forecast
            const forecastResponse = await fetch(
                `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric`
            );
            forecastWeather = await forecastResponse.json();

            cityInput.value = currentWeather.name;
            localStorage.setItem('lastCity', currentWeather.name);

            updateCurrentWeather();
            updateForecast();
            updateBackground();
            updateMap(latitude, longitude);

        } catch (err) {
            alert('Error fetching weather for your location.');
        }
    };

    const errorCallback = (error) => {
        let message = 'An unknown geolocation error occurred.';
        switch (error.code) {
            case error.PERMISSION_DENIED:
                message = "Geolocation request denied. Please allow location access in your browser settings.";
                break;
            case error.POSITION_UNAVAILABLE:
                message = "Location information is unavailable.";
                break;
            case error.TIMEOUT:
                message = "The request to get user location timed out.";
                break;
        }
        alert(message);
        console.error("Geolocation Error Details:", error); // Added for more detailed debugging
    };

    const options = { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 };

    navigator.geolocation.getCurrentPosition(successCallback, errorCallback, options);
}


// Update current weather display
function updateCurrentWeather() {
    const cityName = document.getElementById('city-name');
    const cityCountry = document.getElementById('city-country');
    const currentTemp = document.getElementById('current-temp');
    const weatherDesc = document.getElementById('weather-desc');
    const weatherIcon = document.getElementById('weather-icon');
    const humidity = document.getElementById('humidity');
    const windSpeed = document.getElementById('wind-speed');
    const sunrise = document.getElementById('sunrise');
    const sunset = document.getElementById('sunset');
    
    cityName.textContent = currentWeather.name;
    cityCountry.textContent = currentWeather.sys.country;
    
    const temp = isCelsius 
        ? Math.round(currentWeather.main.temp) 
        : Math.round((currentWeather.main.temp * 9/5) + 32);
    currentTemp.textContent = `${temp}°${isCelsius ? 'C' : 'F'}`;
    
    weatherDesc.textContent = currentWeather.weather[0].description;
    weatherIcon.textContent = getWeatherEmoji(currentWeather.weather[0].main);
    humidity.textContent = `${currentWeather.main.humidity}%`;
    
    const wind = isCelsius 
        ? `${Math.round(currentWeather.wind.speed * 3.6)} km/h` 
        : `${Math.round(currentWeather.wind.speed * 2.237)} mph`;
    windSpeed.textContent = wind;
    
    sunrise.textContent = formatTime(currentWeather.sys.sunrise, currentWeather.timezone);
    sunset.textContent = formatTime(currentWeather.sys.sunset, currentWeather.timezone);
    
    updateDateTime();
}

// Update forecast display
function updateForecast() {
    // Clear previous forecast
    forecastContainer.innerHTML = '';
    
    // Get daily forecast (API returns 3-hour intervals, we need one per day)
    const dailyForecast = [];
    const daysAdded = new Set();
    
    forecastWeather.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString('en-US', { weekday: 'short' });
        
        if (!daysAdded.has(day) && dailyForecast.length < 5) {
            daysAdded.add(day);
            dailyForecast.push({
                day,
                temp: item.main.temp,
                minTemp: item.main.temp_min,
                maxTemp: item.main.temp_max,
                description: item.weather[0].description,
                icon: item.weather[0].main
            });
        }
    });
    
    // Create forecast cards
    dailyForecast.forEach(day => {
        const minTemp = isCelsius 
            ? Math.round(day.minTemp) 
            : Math.round((day.minTemp * 9/5) + 32);
        const maxTemp = isCelsius 
            ? Math.round(day.maxTemp) 
            : Math.round((day.maxTemp * 9/5) + 32);
        
        const card = document.createElement('div');
        card.className = 'bg-white/10 backdrop-blur-md p-4 rounded-xl hover:bg-white/20 transition cursor-pointer';
        card.innerHTML = `
            <p class="text-lg font-medium text-white">${day.day}</p>
            <div class="text-4xl my-3">${getWeatherEmoji(day.icon)}</div>
            <p class="text-white/80">${day.description}</p>
            <div class="flex justify-between mt-4">
                <span class="text-white font-bold">${maxTemp}°${isCelsius ? 'C' : 'F'}</span>
                <span class="text-white/70">${minTemp}°${isCelsius ? 'C' : 'F'}</span>
            </div>
        `;
        
        forecastContainer.appendChild(card);
    });
}

// Update background based on weather
function updateBackground() {
    // Clear previous effects
    backgroundEffects.innerHTML = '';
    
    const weatherType = currentWeather.weather[0].main.toLowerCase();
    const body = document.body;
    
    // Set background color based on weather
    switch(weatherType) {
        case 'clear':
            body.className = 'font-poppins bg-gradient-to-br from-yellow-200 to-orange-400';
            createSunRays();
            break;
        case 'rain':
            body.className = 'font-poppins bg-gradient-to-br from-blue-400 to-blue-700';
            createRain();
            break;
        case 'snow':
            body.className = 'font-poppins bg-gradient-to-br from-blue-100 to-blue-300';
            createSnow();
            break;
        case 'clouds':
            body.className = 'font-poppins bg-gradient-to-br from-gray-400 to-gray-600';
            createClouds();
            break;
        case 'thunderstorm':
            body.className = 'font-poppins bg-gradient-to-br from-gray-800 to-gray-900';
            createLightning();
            break;
        default:
            body.className = 'font-poppins bg-gradient-to-br from-blue-400 to-blue-600';
    }
}

// Weather effects
function createSunRays() {
    const sun = document.createElement('div');
    sun.className = 'sun-rays';
    sun.style.top = '20%';
    sun.style.left = '70%';
    backgroundEffects.appendChild(sun);
}

function createRain() {
    for (let i = 0; i < 50; i++) {
        const rain = document.createElement('div');
        rain.className = 'rain';
        rain.style.left = `${Math.random() * 100}%`;
        rain.style.animationDelay = `${Math.random() * 2}s`;
        backgroundEffects.appendChild(rain);
    }
}

function createSnow() {
    for (let i = 0; i < 30; i++) {
        const snowflake = document.createElement('div');
        snowflake.className = 'snowflake';
        snowflake.innerHTML = '❄';
        snowflake.style.left = `${Math.random() * 100}%`;
        snowflake.style.animationDelay = `${Math.random() * 5}s`;
        backgroundEffects.appendChild(snowflake);
    }
}

function createClouds() {
    for (let i = 0; i < 5; i++) {
        const cloud = document.createElement('div');
        cloud.className = 'cloud';
        cloud.style.top = `${10 + (Math.random() * 30)}%`;
        cloud.style.animationDuration = `${30 + (Math.random() * 30)}s`;
        backgroundEffects.appendChild(cloud);
    }
}

function createLightning() {
    const lightning = document.createElement('div');
    lightning.className = 'lightning';
    backgroundEffects.appendChild(lightning);
}

// Helper functions
function getWeatherEmoji(weather) {
    const emojis = {
        'Clear': '☀️',
        'Clouds': '☁️',
        'Rain': '🌧️',
        'Drizzle': '🌦️',
        'Thunderstorm': '⛈️',
        'Snow': '❄️',
        'Mist': '🌫️',
        'Smoke': '💨',
        'Haze': '🌫️',
        'Dust': '💨',
        'Fog': '🌫️',
        'Sand': '💨',
        'Ash': '💨',
        'Squall': '🌬️',
        'Tornado': '🌪️'
    };
    return emojis[weather] || '🌤️';
}

function formatTime(timestamp, timezone) {
    const date = new Date((timestamp + timezone) * 1000);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function updateDateTime() {
    if (!currentWeather.timezone) return;
    
    const now = new Date();
    const localTime = new Date(now.getTime() + (now.getTimezoneOffset() * 60000) + (currentWeather.timezone * 1000));
    
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    document.getElementById('current-date').textContent = localTime.toLocaleDateString(undefined, options);
    document.getElementById('current-time').textContent = localTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function toggleTemperatureUnit() {
    isCelsius = !isCelsius;
    tempToggle.textContent = isCelsius ? '°C / °F' : '°F / °C';
    updateCurrentWeather();
    updateForecast();
}

function updateMap(lat, lon) {
    if (!map) {
        // First time creating the map
        map = L.map('map').setView([lat, lon], 10);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        L.marker([lat, lon]).addTo(map)
            .bindPopup(currentWeather.name)
            .openPopup();
    } else {
        // Update existing map
        map.setView([lat, lon], 10);

        // Remove previous markers
        map.eachLayer(layer => {
            if (layer instanceof L.Marker) map.removeLayer(layer);
        });

        L.marker([lat, lon]).addTo(map)
            .bindPopup(currentWeather.name)
            .openPopup();
    }
}

// Initialize the app
init();
