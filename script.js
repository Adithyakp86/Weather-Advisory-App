// API Configuration
// IMPORTANT: Replace 'YOUR_API_KEY_HERE' with your actual OpenWeatherMap API key
// Get your free API key at: https://openweathermap.org/api
const API_KEY = 'YOUR_API_KEY_HERE'; // Replace with your OpenWeatherMap API key

// For demo purposes only - in a real app, this should be handled securely
// Never expose API keys in client-side code in production
const DEMO_API_KEY = 'YOUR_API_KEY_HERE';
const BASE_URL = 'https://api.openweathermap.org/data/2.5';
const FORECAST_URL = 'https://api.openweathermap.org/data/2.5/forecast';

// DOM Elements
const cityInput = document.getElementById('cityInput');
const getWeatherBtn = document.getElementById('getWeatherBtn');
const useLocationBtn = document.getElementById('useLocationBtn');
const themeToggle = document.getElementById('themeToggle');
const celsiusBtn = document.getElementById('celsiusBtn');
const fahrenheitBtn = document.getElementById('fahrenheitBtn');
const loadingSpinner = document.getElementById('loadingSpinner');
const errorMessage = document.getElementById('errorMessage');
const weatherDisplay = document.getElementById('weatherDisplay');
const forecastDisplay = document.getElementById('forecastDisplay');
const cityName = document.getElementById('cityName');
const dateDisplay = document.getElementById('dateDisplay');
const temperature = document.getElementById('temperature');
const weatherIcon = document.getElementById('weatherIcon');
const weatherCondition = document.getElementById('weatherCondition');
const humidity = document.getElementById('humidity');
const windSpeed = document.getElementById('windSpeed');
const feelsLike = document.getElementById('feelsLike');
const advisoryMessage = document.getElementById('advisoryMessage');
const forecastContainer = document.getElementById('forecastContainer');
const lastUpdated = document.getElementById('lastUpdated');
const tempUnit = document.querySelector('.temp-unit');
const suggestionsDropdown = document.getElementById('suggestionsDropdown');

// Popular cities for suggestions
const popularCities = [
    'New York', 'London', 'Paris', 'Tokyo', 'Sydney', 'Dubai', 'Singapore', 
    'Mumbai', 'Delhi', 'Bangkok', 'Rome', 'Barcelona', 'Amsterdam', 'Vienna',
    'Prague', 'Berlin', 'Madrid', 'Athens', 'Istanbul', 'Moscow', 'Beijing',
    'Shanghai', 'Hong Kong', 'Seoul', 'Jakarta', 'Kuala Lumpur', 'Bali',
    'Los Angeles', 'Chicago', 'Toronto', 'Vancouver', 'Mexico City', 'São Paulo',
    'Buenos Aires', 'Lima', 'Santiago', 'Cairo', 'Cape Town', 'Lagos',
    'Nairobi', 'Johannesburg', 'Casablanca', 'Dublin', 'Oslo', 'Stockholm',
    'Helsinki', 'Warsaw', 'Budapest', 'Vienna', 'Zurich', 'Geneva'
];

// State variables
let currentUnit = 'celsius'; // Default unit
let currentWeatherData = null;

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    // Load saved city from localStorage
    const savedCity = localStorage.getItem('lastSearchedCity');
    if (savedCity) {
        cityInput.value = savedCity;
    }
    
    // Set current date
    updateDateDisplay();
    
    // Add event listeners
    getWeatherBtn.addEventListener('click', getWeatherByCity);
    cityInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            getWeatherByCity();
        }
    });
    
    // Add input event for city suggestions
    cityInput.addEventListener('input', handleCityInput);
    
    // Add click outside to hide suggestions
    document.addEventListener('click', function(e) {
        if (!cityInput.contains(e.target) && !suggestionsDropdown.contains(e.target)) {
            hideSuggestions();
        }
    });
    
    useLocationBtn.addEventListener('click', getWeatherByLocation);
    themeToggle.addEventListener('click', toggleTheme);
    celsiusBtn.addEventListener('click', () => changeTemperatureUnit('celsius'));
    fahrenheitBtn.addEventListener('click', () => changeTemperatureUnit('fahrenheit'));
    
    // Check if user has previously selected dark theme
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-theme');
    }
    
    // Add animation to main elements
    animateElements();
});

// Animate elements on page load
function animateElements() {
    // Add animation classes to elements
    const elements = document.querySelectorAll('.weather-display, .forecast-display, .search-container');
    elements.forEach((el, index) => {
        setTimeout(() => {
            el.classList.add('animated', 'fadeIn');
        }, 300 * index);
    });
}

// Handle city input for suggestions
function handleCityInput() {
    const inputValue = cityInput.value.trim().toLowerCase();
    
    if (inputValue.length === 0) {
        hideSuggestions();
        return;
    }
    
    const filteredCities = popularCities.filter(city => 
        city.toLowerCase().includes(inputValue)
    ).slice(0, 8); // Limit to 8 suggestions
    
    if (filteredCities.length > 0) {
        showSuggestions(filteredCities);
    } else {
        hideSuggestions();
    }
}

// Show city suggestions
function showSuggestions(cities) {
    suggestionsDropdown.innerHTML = '';
    
    cities.forEach(city => {
        const suggestionItem = document.createElement('div');
        suggestionItem.className = 'suggestion-item';
        suggestionItem.innerHTML = `
            <i class="fas fa-location-dot"></i>
            <span class="suggestion-text">${city}</span>
        `;
        
        suggestionItem.addEventListener('click', () => {
            cityInput.value = city;
            hideSuggestions();
            getWeatherByCity();
        });
        
        suggestionsDropdown.appendChild(suggestionItem);
    });
    
    suggestionsDropdown.classList.remove('hidden');
}

// Hide suggestions
function hideSuggestions() {
    suggestionsDropdown.classList.add('hidden');
}

// Update date display
function updateDateDisplay() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateDisplay.textContent = now.toLocaleDateString('en-US', options);
}

// Toggle between light and dark themes
function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    const isDarkTheme = document.body.classList.contains('dark-theme');
    localStorage.setItem('theme', isDarkTheme ? 'dark' : 'light');
}

// Change temperature unit
function changeTemperatureUnit(unit) {
    currentUnit = unit;
    
    // Update active button
    celsiusBtn.classList.toggle('active', unit === 'celsius');
    fahrenheitBtn.classList.toggle('active', unit === 'fahrenheit');
    
    // Update unit display
    tempUnit.textContent = unit === 'celsius' ? '°C' : '°F';
    
    // Refresh current weather display if we have data
    if (currentWeatherData) {
        showWeather(currentWeatherData);
    }
    
    // Refresh forecast if displayed
    if (forecastDisplay.classList.contains('hidden') === false) {
        // Forecast data would need to be reprocessed with new units
        // For simplicity, we'll just update the display with the same data
        // In a real app, we'd fetch new data or convert the existing data
    }
}

// Get weather by city name
async function getWeatherByCity() {
    const city = cityInput.value.trim();
    
    if (!city) {
        showError('Please enter a city name');
        return;
    }
    
    try {
        showLoading();
        const weatherData = await fetchWeather(city);
        const forecastData = await fetchForecast(city);
        
        // Save city to localStorage
        localStorage.setItem('lastSearchedCity', city);
        
        // Store current weather data
        currentWeatherData = weatherData;
        
        // Display weather information
        showWeather(weatherData);
        showForecast(forecastData);
        
        // Hide loading and error
        hideLoading();
        hideError();
        
        // Show displays
        weatherDisplay.classList.remove('hidden');
        forecastDisplay.classList.remove('hidden');
        
        // Update last updated time
        updateLastUpdated();
        
        // Apply weather-specific background
        applyWeatherBackground(weatherData.weather[0].main.toLowerCase());
        
    } catch (error) {
        console.error('Error fetching weather:', error);
        hideLoading();
        showError(error.message || 'Failed to fetch weather data');
    }
}

// Get weather by user's location
async function getWeatherByLocation() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser');
        return;
    }
    
    try {
        showLoading();
        
        const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
                timeout: 10000,
                enableHighAccuracy: true
            });
        });
        
        const { latitude, longitude } = position.coords;
        const weatherData = await fetchWeatherByCoords(latitude, longitude);
        const forecastData = await fetchForecastByCoords(latitude, longitude);
        
        // Store current weather data
        currentWeatherData = weatherData;
        
        // Display weather information
        showWeather(weatherData);
        showForecast(forecastData);
        
        // Hide loading and error
        hideLoading();
        hideError();
        
        // Show displays
        weatherDisplay.classList.remove('hidden');
        forecastDisplay.classList.remove('hidden');
        
        // Update last updated time
        updateLastUpdated();
        
        // Apply weather-specific background
        applyWeatherBackground(weatherData.weather[0].main.toLowerCase());
        
    } catch (error) {
        console.error('Error getting location weather:', error);
        hideLoading();
        
        if (error.code === error.TIMEOUT) {
            showError('Location request timed out. Please try again.');
        } else {
            showError('Unable to retrieve your location. Please enable location services.');
        }
    }
}

// Fetch weather data from OpenWeatherMap API
async function fetchWeather(city) {
    if (!API_KEY || API_KEY === 'YOUR_API_KEY_HERE') {
        throw new Error('Please set your OpenWeatherMap API key in the script');
    }
    
    const response = await fetch(`${BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`);
    
    if (!response.ok) {
        if (response.status === 404) {
            throw new Error('City not found. Please check the spelling and try again.');
        } else if (response.status === 429) {
            throw new Error('API request limit exceeded. Please try again later.');
        } else {
            throw new Error('Failed to fetch weather data. Please check your internet connection.');
        }
    }
    
    const data = await response.json();
    return data;
}

// Fetch weather data by coordinates
async function fetchWeatherByCoords(lat, lon) {
    if (!API_KEY || API_KEY === 'YOUR_API_KEY_HERE') {
        throw new Error('Please set your OpenWeatherMap API key in the script');
    }
    
    const response = await fetch(`${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`);
    
    if (!response.ok) {
        throw new Error('Failed to fetch weather data for your location.');
    }
    
    const data = await response.json();
    return data;
}

// Fetch forecast data
async function fetchForecast(city) {
    if (!API_KEY || API_KEY === 'YOUR_API_KEY_HERE') {
        throw new Error('Please set your OpenWeatherMap API key in the script');
    }
    
    const response = await fetch(`${FORECAST_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`);
    
    if (!response.ok) {
        throw new Error('Failed to fetch forecast data.');
    }
    
    const data = await response.json();
    return data;
}

// Fetch forecast data by coordinates
async function fetchForecastByCoords(lat, lon) {
    if (!API_KEY || API_KEY === 'YOUR_API_KEY_HERE') {
        throw new Error('Please set your OpenWeatherMap API key in the script');
    }
    
    const response = await fetch(`${FORECAST_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`);
    
    if (!response.ok) {
        throw new Error('Failed to fetch forecast data for your location.');
    }
    
    const data = await response.json();
    return data;
}

// Display weather information
function showWeather(data) {
    // Update basic weather info
    cityName.textContent = `${data.name}, ${data.sys.country}`;
    weatherCondition.textContent = data.weather[0].description.charAt(0).toUpperCase() + data.weather[0].description.slice(1);
    
    // Convert temperature based on selected unit
    let temp = Math.round(data.main.temp);
    let feels = Math.round(data.main.feels_like);
    
    if (currentUnit === 'fahrenheit') {
        temp = Math.round((temp * 9/5) + 32);
        feels = Math.round((feels * 9/5) + 32);
    }
    
    // Add animation to temperature
    temperature.textContent = temp;
    temperature.classList.add('pulse');
    setTimeout(() => {
        temperature.classList.remove('pulse');
    }, 1000);
    
    // Update feels like
    let feelsLikeTemp = feels;
    if (currentUnit === 'fahrenheit') {
        feelsLikeTemp = Math.round((data.main.feels_like * 9/5) + 32);
    }
    feelsLike.textContent = `${feelsLikeTemp}°${currentUnit === 'celsius' ? 'C' : 'F'}`;
    
    // Update weather icon
    const iconCode = data.weather[0].icon;
    weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
    weatherIcon.alt = data.weather[0].description;
    
    // Add animation to weather icon
    weatherIcon.classList.add('bounce');
    setTimeout(() => {
        weatherIcon.classList.remove('bounce');
    }, 3000);
    
    // Update details
    humidity.textContent = `${data.main.humidity}%`;
    
    // Convert wind speed from m/s to km/h
    const windSpeedKmh = Math.round(data.wind.speed * 3.6);
    windSpeed.textContent = `${windSpeedKmh} km/h`;
    
    // Generate and display advisory
    const advisory = generateAdvisory(data);
    advisoryMessage.textContent = advisory;
    advisoryMessage.className = 'advisory-message'; // Reset classes
    advisoryMessage.classList.add(`advisory-${data.weather[0].main.toLowerCase()}`);
    
    // Add animation to advisory
    advisoryMessage.style.opacity = '0';
    setTimeout(() => {
        advisoryMessage.style.opacity = '1';
        advisoryMessage.style.transition = 'opacity 0.5s ease';
    }, 100);
}

// Display forecast information
function showForecast(data) {
    // Clear existing forecast
    forecastContainer.innerHTML = '';
    
    // Group forecast data by date (get one forecast per day)
    const dailyForecasts = {};
    const now = new Date();
    
    data.list.forEach(forecast => {
        const forecastDate = new Date(forecast.dt * 1000);
        
        // Only include forecasts for future days (not today)
        if (forecastDate.getDate() !== now.getDate() || forecastDate.getMonth() !== now.getMonth()) {
            const dateKey = forecastDate.toDateString();
            
            // Only take the midday forecast for each day (closest to noon)
            if (!dailyForecasts[dateKey] || 
                Math.abs(forecastDate.getHours() - 12) < Math.abs(new Date(dailyForecasts[dateKey].dt * 1000).getHours() - 12)) {
                dailyForecasts[dateKey] = forecast;
            }
        }
    });
    
    // Take only the first 5 days
    const forecastArray = Object.values(dailyForecasts).slice(0, 5);
    
    forecastArray.forEach((forecast, index) => {
        const forecastDate = new Date(forecast.dt * 1000);
        const day = forecastDate.toLocaleDateString('en-US', { weekday: 'short' });
        const date = forecastDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        // Convert temperature based on selected unit
        let temp = Math.round(forecast.main.temp);
        if (currentUnit === 'fahrenheit') {
            temp = Math.round((temp * 9/5) + 32);
        }
        
        const iconCode = forecast.weather[0].icon;
        
        const forecastElement = document.createElement('div');
        forecastElement.className = 'forecast-item animated fadeIn';
        forecastElement.style.animationDelay = `${index * 0.1}s`;
        forecastElement.innerHTML = `
            <div class="forecast-date">${day}<br>${date}</div>
            <img src="https://openweathermap.org/img/wn/${iconCode}.png" alt="${forecast.weather[0].description}" class="forecast-icon">
            <div class="forecast-temp">${temp}°${currentUnit === 'celsius' ? 'C' : 'F'}</div>
        `;
        
        forecastContainer.appendChild(forecastElement);
    });
    
    // Show forecast section if we have data
    if (forecastArray.length > 0) {
        forecastDisplay.classList.remove('hidden');
        // Add animation to forecast section
        setTimeout(() => {
            forecastDisplay.classList.add('animated', 'fadeIn');
        }, 100);
    }
}

// Generate weather advisory based on weather conditions
function generateAdvisory(weatherData) {
    const weatherMain = weatherData.weather[0].main.toLowerCase();
    const temp = weatherData.main.temp;
    const windSpeed = weatherData.wind.speed; // in m/s
    const humidity = weatherData.main.humidity;
    
    // Define advisory messages based on conditions
    const advisories = {
        rain: [
            "Carry an umbrella and wear waterproof clothing",
            "Avoid unnecessary travel during heavy rainfall",
            "Drive carefully as roads may be slippery"
        ],
        drizzle: [
            "Light rain expected, carry a light raincoat",
            "Roads may be wet, drive with caution"
        ],
        thunderstorm: [
            "Avoid outdoor activities during thunderstorms",
            "Stay away from windows and electrical appliances",
            "Postpone any outdoor plans until the storm passes"
        ],
        snow: [
            "Wear warm clothing and waterproof boots",
            "Drive carefully on icy roads",
            "Keep emergency supplies in your vehicle"
        ],
        clear: [
            "Great weather for outdoor activities!",
            "Don't forget sunscreen and sunglasses",
            "Perfect day to enjoy nature"
        ],
        clouds: [
            "Partly cloudy, pleasant weather expected",
            "Good day for outdoor activities",
            "Temperature may fluctuate, dress in layers"
        ],
        mist: [
            "Visibility may be reduced, drive carefully",
            "Carry a light jacket as it might feel damp"
        ],
        fog: [
            "Poor visibility expected, drive slowly",
            "Use low beam headlights and maintain safe distance"
        ],
        haze: [
            "Air quality may be affected, consider staying indoors if sensitive",
            "Wear a mask if you have respiratory issues"
        ]
    };
    
    // Temperature-based advisories
    if (temp > 35) {
        return "High temperature alert! Stay hydrated, avoid afternoon travel, wear light clothing, and seek shade when possible.";
    } else if (temp < 5) {
        return "Cold weather advisory! Wear warm clothes, cover exposed skin, and stay indoors if possible.";
    } else if (windSpeed > 10) { // 10 m/s = 36 km/h
        return "Windy conditions! Secure loose items outdoors, wear appropriate clothing, and be cautious when driving.";
    } else if (humidity > 80 && weatherMain === 'rain') {
        return "High humidity with rain! Expect discomfort and possible mold issues. Ensure proper ventilation indoors.";
    } else if (advisories[weatherMain]) {
        // Return a random advisory from the appropriate category
        const randomIndex = Math.floor(Math.random() * advisories[weatherMain].length);
        return advisories[weatherMain][randomIndex];
    } else {
        // Default advisory for any other conditions
        return "Weather looks good today! Enjoy your day with appropriate precautions.";
    }
}

// Apply weather-specific background class
function applyWeatherBackground(weatherCondition) {
    // Remove all weather background classes
    document.body.classList.remove('sunny', 'rainy', 'cloudy', 'snowy', 'stormy');
    
    // Add appropriate class based on weather
    if (weatherCondition.includes('clear')) {
        document.body.classList.add('sunny');
    } else if (weatherCondition.includes('rain') || weatherCondition.includes('drizzle')) {
        document.body.classList.add('rainy');
    } else if (weatherCondition.includes('cloud') || weatherCondition.includes('mist')) {
        document.body.classList.add('cloudy');
    } else if (weatherCondition.includes('snow')) {
        document.body.classList.add('snowy');
    } else if (weatherCondition.includes('thunderstorm') || weatherCondition.includes('storm')) {
        document.body.classList.add('stormy');
    }
}

// Show loading spinner
function showLoading() {
    loadingSpinner.classList.remove('hidden');
    // Add fade animation
    loadingSpinner.style.opacity = '0';
    setTimeout(() => {
        loadingSpinner.style.opacity = '1';
        loadingSpinner.style.transition = 'opacity 0.3s ease';
    }, 10);
    
    weatherDisplay.classList.add('hidden');
    forecastDisplay.classList.add('hidden');
}

// Hide loading spinner
function hideLoading() {
    // Add fade out animation
    loadingSpinner.style.opacity = '0';
    loadingSpinner.style.transition = 'opacity 0.3s ease';
    setTimeout(() => {
        loadingSpinner.classList.add('hidden');
    }, 300);
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
}

// Hide error message
function hideError() {
    errorMessage.classList.add('hidden');
}

// Update last updated time
function updateLastUpdated() {
    const now = new Date();
    lastUpdated.textContent = now.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
    });
}

// Add smooth scrolling for navigation links
document.addEventListener('DOMContentLoaded', function() {
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                // Calculate offset to account for fixed header
                const headerOffset = 80;
                const elementPosition = targetSection.offsetTop;
                const offsetPosition = elementPosition - headerOffset;
                
                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
            
            // Update active link
            navLinks.forEach(navLink => navLink.classList.remove('active'));
            this.classList.add('active');
        });
    });
    
    // Add scroll event listener to update active nav link based on section in view
    window.addEventListener('scroll', function() {
        const sections = document.querySelectorAll('section');
        const scrollPos = window.scrollY + 100; // Add offset for better accuracy
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            const sectionId = section.getAttribute('id');
            
            if (scrollPos >= sectionTop && scrollPos < sectionTop + sectionHeight) {
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${sectionId}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    });
});

// Check internet connectivity
window.addEventListener('online', function() {
    console.log('Online');
    hideError(); // Hide offline message when back online
});

window.addEventListener('offline', function() {
    showError('You are offline. Some features may not work properly.');
});

// Handle potential API key not set
function checkApiKey() {
    if (!API_KEY || API_KEY === 'YOUR_API_KEY_HERE') {
        console.warn('API key not set. Please add your OpenWeatherMap API key to use the app.');
        // Show a message to the user
        if (cityInput.value.trim() === '') {
            cityInput.placeholder = 'Enter city (add API key first)';
        }
        return false;
    }
    return true;
}

// Add API key check before making requests
async function getWeatherByCity() {
    if (!checkApiKey()) {
        showError('Please set your OpenWeatherMap API key in the script first.');
        return;
    }
    
    const city = cityInput.value.trim();
    
    if (!city) {
        showError('Please enter a city name');
        return;
    }
    
    try {
        showLoading();
        const weatherData = await fetchWeather(city);
        const forecastData = await fetchForecast(city);
        
        // Save city to localStorage
        localStorage.setItem('lastSearchedCity', city);
        
        // Store current weather data
        currentWeatherData = weatherData;
        
        // Display weather information
        showWeather(weatherData);
        showForecast(forecastData);
        
        // Hide loading and error
        hideLoading();
        hideError();
        
        // Show displays
        weatherDisplay.classList.remove('hidden');
        forecastDisplay.classList.remove('hidden');
        
        // Update last updated time
        updateLastUpdated();
        
        // Apply weather-specific background
        applyWeatherBackground(weatherData.weather[0].main.toLowerCase());
        
    } catch (error) {
        console.error('Error fetching weather:', error);
        hideLoading();
        showError(error.message || 'Failed to fetch weather data');
    }
}

// Update location function as well
async function getWeatherByLocation() {
    if (!checkApiKey()) {
        showError('Please set your OpenWeatherMap API key in the script first.');
        return;
    }
    
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser');
        return;
    }
    
    try {
        showLoading();
        
        const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
                timeout: 10000,
                enableHighAccuracy: true
            });
        });
        
        const { latitude, longitude } = position.coords;
        const weatherData = await fetchWeatherByCoords(latitude, longitude);
        const forecastData = await fetchForecastByCoords(latitude, longitude);
        
        // Store current weather data
        currentWeatherData = weatherData;
        
        // Display weather information
        showWeather(weatherData);
        showForecast(forecastData);
        
        // Hide loading and error
        hideLoading();
        hideError();
        
        // Show displays
        weatherDisplay.classList.remove('hidden');
        forecastDisplay.classList.remove('hidden');
        
        // Update last updated time
        updateLastUpdated();
        
        // Apply weather-specific background
        applyWeatherBackground(weatherData.weather[0].main.toLowerCase());
        
    } catch (error) {
        console.error('Error getting location weather:', error);
        hideLoading();
        
        if (error.code === error.TIMEOUT) {
            showError('Location request timed out. Please try again.');
        } else {
            showError('Unable to retrieve your location. Please enable location services.');
        }
    }
}