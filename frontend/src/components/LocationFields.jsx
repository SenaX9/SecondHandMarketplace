import { useState } from "react";
import {
  getTownships,
  MYANMAR_CITIES,
  MYANMAR_LOCATIONS,
  OTHER_LOCATION,
} from "../data/myanmarLocations";

export default function LocationFields({
  idPrefix,
  city,
  township,
  onCityChange,
  onTownshipChange,
}) {
  const [selectedCity, setSelectedCity] = useState(() => {
    if (!city) return "";
    return MYANMAR_LOCATIONS[city] ? city : OTHER_LOCATION;
  });

  const initialTownships = getTownships(selectedCity);
  const [selectedTownship, setSelectedTownship] = useState(() => {
    if (!township) return "";
    return initialTownships.includes(township) ? township : OTHER_LOCATION;
  });

  const cityIsOther = selectedCity === OTHER_LOCATION;
  const townshipIsOther = selectedTownship === OTHER_LOCATION;
  const townshipOptions = cityIsOther ? [] : getTownships(selectedCity);

  function handleCityChange(event) {
    const value = event.target.value;
    setSelectedCity(value);
    setSelectedTownship("");
    onCityChange(value === OTHER_LOCATION ? "" : value);
    onTownshipChange("");
  }

  function handleTownshipChange(event) {
    const value = event.target.value;
    setSelectedTownship(value);
    onTownshipChange(value === OTHER_LOCATION ? "" : value);
  }

  return (
    <div className="row g-3">
      <div className="col-sm-6">
        <label className="form-label" htmlFor={`${idPrefix}-city`}>
          City
        </label>
        <select
          id={`${idPrefix}-city`}
          className="form-select"
          value={selectedCity}
          onChange={handleCityChange}
          required
        >
          <option value="">Choose a city</option>
          {MYANMAR_CITIES.map((cityName) => (
            <option key={cityName} value={cityName}>
              {cityName}
            </option>
          ))}
          <option value={OTHER_LOCATION}>Other</option>
        </select>
        {cityIsOther && (
          <input
            className="form-control mt-2"
            value={city}
            onChange={(event) => onCityChange(event.target.value)}
            placeholder="Enter your city"
            aria-label="Enter custom city"
            maxLength={100}
            required
          />
        )}
      </div>

      <div className="col-sm-6">
        <label className="form-label" htmlFor={`${idPrefix}-township`}>
          Township
        </label>
        <select
          id={`${idPrefix}-township`}
          className="form-select"
          value={selectedTownship}
          onChange={handleTownshipChange}
          disabled={!selectedCity}
          required
        >
          <option value="">Choose a township</option>
          {townshipOptions.map((townshipName) => (
            <option key={townshipName} value={townshipName}>
              {townshipName}
            </option>
          ))}
          {selectedCity && <option value={OTHER_LOCATION}>Other</option>}
        </select>
        {townshipIsOther && (
          <input
            className="form-control mt-2"
            value={township}
            onChange={(event) => onTownshipChange(event.target.value)}
            placeholder="Enter your township"
            aria-label="Enter custom township"
            maxLength={100}
            required
          />
        )}
      </div>
    </div>
  );
}
