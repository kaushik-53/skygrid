
const CONFIG = {
    API_KEY: 'dc59b2e480ee1de407464872b04ec4e4', 
    BASE_URL: 'https://api.openweathermap.org/data/2.5/weather',
    DEFAULT_CITY: 'Delhi',
    UNITS: {
        metric: {
            temp: '°C',
            speed: 'm/s',
            pressure: 'hPa'
        },
        imperial: {
            temp: '°F',
            speed: 'mph',
            pressure: 'hPa'
        }
    }
};

// Application State
const AppState = {
    currentUnit: 'metric',
    lastCity: CONFIG.DEFAULT_CITY,
    weatherData: null
};

// DOM Elements Cache
const Elements = {
    // Input elements
    cityInput: document.getElementById('cityInput'),
    searchBtn: document.getElementById('searchBtn'),
    unitToggle: document.getElementById('unitToggle'),
    
    // Display containers
    weatherDisplay: document.getElementById('weatherDisplay'),
    loader: document.getElementById('loader'),
    errorMessage: document.getElementById('errorMessage'),
    
    // Weather data elements
    cityName: document.getElementById('cityName'),
    currentDate: document.getElementById('currentDate'),
    temperature: document.getElementById('temperature'),
    temperatureUnit: document.getElementById('temperatureUnit'),
    weatherDescription: document.getElementById('weatherDescription'),
    weatherIcon: document.getElementById('weatherIcon'),
    feelsLike: document.getElementById('feelsLike'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('windSpeed'),
    pressure: document.getElementById('pressure'),
    
    // Sample city buttons
    sampleCities: document.querySelectorAll('.sample-city')
};

// Utility Functions
const Utils = {
    // Format date
    formatDate: () => {
        const now = new Date();
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        };
        return now.toLocaleDateString('en-US', options);
    },

    // Convert temperature between units
    convertTemperature: (temp, fromUnit, toUnit) => {
        if (fromUnit === 'metric' && toUnit === 'imperial') {
            return (temp * 9/5) + 32;
        } else if (fromUnit === 'imperial' && toUnit === 'metric') {
            return (temp - 32) * 5/9;
        }
        return temp;
    },

    // Convert wind speed between units
    convertWindSpeed: (speed, fromUnit, toUnit) => {
        if (fromUnit === 'metric' && toUnit === 'imperial') {
            return speed * 2.237; // m/s to mph
        } else if (fromUnit === 'imperial' && toUnit === 'metric') {
            return speed / 2.237; // mph to m/s
        }
        return speed;
    },

    // Get weather icon URL
    getWeatherIconUrl: (iconCode) => {
        return `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
    },

    // Capitalize first letter of each word
    capitalizeWords: (str) => {
        return str.split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }
};

// UI Controller
const UIController = {
    // Show loading state
    showLoading: () => {
        Elements.loader.style.display = 'block';
        Elements.weatherDisplay.style.display = 'none';
        Elements.errorMessage.style.display = 'none';
    },

    // Hide loading state
    hideLoading: () => {
        Elements.loader.style.display = 'none';
    },

    // Show error message
    showError: (message) => {
        Elements.errorMessage.textContent = message;
        Elements.errorMessage.style.display = 'block';
        Elements.weatherDisplay.style.display = 'none';
        Elements.loader.style.display = 'none';
    },

    // Clear error message
    clearError: () => {
        Elements.errorMessage.style.display = 'none';
    },

    // Update weather display
    updateWeatherDisplay: (data, units = AppState.currentUnit) => {
        const unitConfig = CONFIG.UNITS[units];
        
        // Update basic info
        Elements.cityName.textContent = `${data.name}, ${data.sys.country}`;
        Elements.currentDate.textContent = Utils.formatDate();
        Elements.temperature.textContent = Math.round(data.main.temp);
        Elements.temperatureUnit.textContent = unitConfig.temp;
        Elements.weatherDescription.textContent = Utils.capitalizeWords(data.weather[0].description);
        
        // Update weather icon
        const iconCode = data.weather[0].icon;
        Elements.weatherIcon.style.backgroundImage = `url(${Utils.getWeatherIconUrl(iconCode)})`;
        
        // Update detailed info
        Elements.feelsLike.innerHTML = `${Math.round(data.main.feels_like)}<span class="unit">${unitConfig.temp}</span>`;
        Elements.humidity.innerHTML = `${data.main.humidity}<span class="unit">%</span>`;
        Elements.windSpeed.innerHTML = `${units === 'metric' ? data.wind.speed.toFixed(1) : Utils.convertWindSpeed(data.wind.speed, 'metric', units).toFixed(1)}<span class="unit">${unitConfig.speed}</span>`;
        Elements.pressure.innerHTML = `${data.main.pressure}<span class="unit">${unitConfig.pressure}</span>`;
        
        // Show weather display
        Elements.weatherDisplay.style.display = 'block';
        Elements.errorMessage.style.display = 'none';
    },

    // Convert displayed units
    convertDisplayUnits: (toUnit) => {
        if (!AppState.weatherData) return;
        
        const data = AppState.weatherData;
        const convertedData = {
            ...data,
            main: {
                ...data.main,
                temp: Utils.convertTemperature(data.main.temp, 'metric', toUnit),
                feels_like: Utils.convertTemperature(data.main.feels_like, 'metric', toUnit)
            },
            wind: {
                ...data.wind,
                speed: Utils.convertWindSpeed(data.wind.speed, 'metric', toUnit)
            }
        };
        
        UIController.updateWeatherDisplay(convertedData, toUnit);
    }
};

// API Controller
const APIController = {
    // Fetch weather data by city name
    async fetchWeatherByCity(city) {
        try {
            UIController.showLoading();
            UIController.clearError();
            
            const response = await fetch(
                `${CONFIG.BASE_URL}?q=${encodeURIComponent(city)}&appid=${CONFIG.API_KEY}&units=metric`
            );
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'City not found');
            }
            
            const data = await response.json();
            return data;
        } catch (error) {
            throw error;
        } finally {
            UIController.hideLoading();
        }
    },
};

// Event Handlers
const EventHandlers = {
    // Handle city search
    handleSearch: async (city) => {
        if (!city.trim()) {
            UIController.showError('Please enter a city name');
            return;
        }

        try {
            const data = await APIController.fetchWeatherByCity(city);
            AppState.weatherData = data;
            AppState.lastCity = city;
            if (AppState.currentUnit === 'imperial') {
                UIController.convertDisplayUnits('imperial');
            } else {
                UIController.updateWeatherDisplay(data);
            }
            Elements.cityInput.value = '';
        } catch (error) {
            UIController.showError(error.message || 'Failed to fetch weather data. Please try again.');
        }
    },

    // Handle unit toggle
    handleUnitToggle: () => {
        const newUnit = AppState.currentUnit === 'metric' ? 'imperial' : 'metric';
        AppState.currentUnit = newUnit;
        
        // Update toggle button text
        Elements.unitToggle.textContent = newUnit === 'metric' ? '°C / °F' : '°F / °C';
        Elements.unitToggle.setAttribute('data-unit', newUnit);
        
        // Convert and update display
        UIController.convertDisplayUnits(newUnit);
    },

    // Initialize event listeners
    initEventListeners: () => {
        // Search button click
        Elements.searchBtn.addEventListener('click', () => {
            EventHandlers.handleSearch(Elements.cityInput.value);
        });

        // Enter key in input field
        Elements.cityInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                EventHandlers.handleSearch(Elements.cityInput.value);
            }
        });

        // Unit toggle button
        Elements.unitToggle.addEventListener('click', EventHandlers.handleUnitToggle);

        // Sample city buttons
        Elements.sampleCities.forEach(button => {
            button.addEventListener('click', () => {
                const city = button.getAttribute('data-city');
                Elements.cityInput.value = city;
                EventHandlers.handleSearch(city);
            });
        });
    }
};

// Application Initialization
const App = {
    init: async () => {
        console.log(`
        ============================================
        WEATHER FORECAST WEBSITE
        ============================================
        
        IMPORTANT: Please set up your API key:
        
        1. Get a FREE API key from:
           https://openweathermap.org/api
        
        2. Replace the API_KEY in CONFIG object:
           Find: API_KEY: 'YOUR_API_KEY_HERE'
           Replace with your actual API key
        
        3. Save and run the application
        
        ============================================
        `);

        // Check if API key is set
        if (CONFIG.API_KEY === 'YOUR_API_KEY_HERE') {
            UIController.showError('Please set your OpenWeatherMap API key in script.js');
            return;
        }

        // Initialize event listeners
        EventHandlers.initEventListeners();

        // Load default city
        try {
            const data = await APIController.fetchWeatherByCity(CONFIG.DEFAULT_CITY);
            AppState.weatherData = data;
            UIController.updateWeatherDisplay(data);
        } catch (error) {
            UIController.showError('Failed to load default city. Please check your API key.');
        }
    }
};

// Start the application when DOM is loaded
document.addEventListener('DOMContentLoaded', App.init);