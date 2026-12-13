
import { useEffect, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap
} from 'react-leaflet'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './EmergencyMap.css'

import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

const DEFAULT_POSITION = [13.828, 77.493]

const emergencyIcon = new L.Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

const resourceIcon = new L.Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [22, 36],
  iconAnchor: [11, 36],
  popupAnchor: [1, -30],
  shadowSize: [36, 36]
})

function MapUpdater({ position }) {
  const map = useMap()

  useEffect(() => {
    if (position) {
      map.flyTo(position, 14, { duration: 1.5 })
    }
  }, [position, map])

  return null
}

function getDistance(lat1, lon1, lat2, lon2) {
  const toRadians = value => (value * Math.PI) / 180
  const earthRadius = 6371

  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2

  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function getResourceType(tags = {}) {
  if (tags.amenity === 'hospital') return 'Hospital'
  if (tags.amenity === 'clinic') return 'Clinic'
  if (tags.amenity === 'police') return 'Police'
  if (tags.emergency === 'fire_hydrant' || tags.amenity === 'fire_station') {
    return 'Fire Service'
  }
  if (tags.amenity === 'shelter') return 'Shelter'
  if (tags.amenity === 'ambulance_station') return 'Ambulance'

  return 'Emergency Resource'
}

function getResourceName(tags = {}) {
  return (
    tags.name ||
    tags['name:en'] ||
    getResourceType(tags)
  )
}

function EmergencyMap({ location = '' }) {
  const [position, setPosition] = useState(DEFAULT_POSITION)
  const [locationFound, setLocationFound] = useState(false)
  const [resources, setResources] = useState([])
  const [loadingLocation, setLoadingLocation] = useState(false)
  const [loadingResources, setLoadingResources] = useState(false)
  const [error, setError] = useState('')
  const [resourceError, setResourceError] = useState('')
  const [filter, setFilter] = useState('All')

  const locateEmergency = async (searchLocation) => {
    if (!searchLocation?.trim()) {
      setError('Please enter an emergency location.')
      return
    }

    setLoadingLocation(true)
    setError('')
    setLocationFound(false)

    try {
      const url =
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(searchLocation)}`

      const response = await fetch(url)

      if (!response.ok) {
        throw new Error('Location service is unavailable.')
      }

      const data = await response.json()

      if (!data.length) {
        throw new Error('Location not found. Please check the location name.')
      }

      const newPosition = [
        Number(data[0].lat),
        Number(data[0].lon)
      ]

      setPosition(newPosition)
      setLocationFound(true)

      await findResources(newPosition)
    } catch (err) {
      setError(err.message || 'Unable to find the location.')
    } finally {
      setLoadingLocation(false)
    }
  }

  const findResources = async (center) => {
    setLoadingResources(true)
    setResourceError('')
    setResources([])

    const [lat, lon] = center
    const radius = 15000

    const query = `
      [out:json][timeout:15];
      (
        node["amenity"~"hospital|clinic|police|fire_station|shelter|ambulance_station"](around:${radius},${lat},${lon});
        way["amenity"~"hospital|clinic|police|fire_station|shelter|ambulance_station"](around:${radius},${lat},${lon});
        relation["amenity"~"hospital|clinic|police|fire_station|shelter|ambulance_station"](around:${radius},${lat},${lon});
      );
      out center;
    `

    const servers = [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter',
      'https://overpass.private.coffee/api/interpreter'
    ]

    let found = false

    for (const server of servers) {
      try {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 20000)

        const response = await fetch(server, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: `data=${encodeURIComponent(query)}`,
          signal: controller.signal
        })

        clearTimeout(timeout)

        if (!response.ok) {
          continue
        }

        const data = await response.json()

        const mappedResources = (data.elements || [])
          .map(item => {
            const resourceLat = item.lat ?? item.center?.lat
            const resourceLon = item.lon ?? item.center?.lon

            if (
              resourceLat === undefined ||
              resourceLon === undefined
            ) {
              return null
            }

            const tags = item.tags || {}

            return {
              id: `${item.type}-${item.id}`,
              name: getResourceName(tags),
              type: getResourceType(tags),
              lat: Number(resourceLat),
              lon: Number(resourceLon),
              distance: getDistance(
                lat,
                lon,
                Number(resourceLat),
                Number(resourceLon)
              ),
              address: [
                tags['addr:street'],
                tags['addr:city']
              ].filter(Boolean).join(', ')
            }
          })
          .filter(Boolean)

        const uniqueResources = Array.from(
          new Map(mappedResources.map(item => [item.id, item])).values()
        ).sort((a, b) => a.distance - b.distance)

        setResources(uniqueResources)
        found = true
        break
      } catch (err) {
        // Try the next available Overpass server.
      }
    }

    if (!found) {
      setResourceError(
        'Nearby resources could not be loaded. Please try again later.'
      )
    }

    setLoadingResources(false)
  }

  useEffect(() => {
    if (location?.trim()) {
      locateEmergency(location)
    }
  }, [location])

  const filteredResources =
    filter === 'All'
      ? resources
      : resources.filter(item => item.type === filter)

  const resourceTypes = [
    'All',
    'Hospital',
    'Clinic',
    'Police',
    'Fire Service',
    'Shelter',
    'Ambulance'
  ]

  return (
    <section className="emergency-map-section">
      <h2>Emergency Location Map</h2>

      <p>
        Locate an emergency and explore nearby emergency resources.
      </p>

      <div className="map-actions">
        <button
          type="button"
          onClick={() => locateEmergency(location)}
          disabled={loadingLocation || !location?.trim()}
        >
          {loadingLocation ? 'Searching...' : 'Locate Emergency'}
        </button>

        <button
          type="button"
          onClick={() => findResources(position)}
          disabled={loadingResources}
        >
          {loadingResources ? 'Searching Resources...' : 'Find Nearby Resources'}
        </button>
      </div>

      {loadingLocation && (
        <p className="map-loading">
          Searching for the emergency location...
        </p>
      )}

      {locationFound && (
        <div className="location-success">
          <span className="location-success-icon">●</span>
          <span>Emergency location found successfully.</span>
        </div>
      )}

      {error && (
        <p className="map-error">{error}</p>
      )}

      <div className="emergency-map-container">
        <MapContainer
          center={position}
          zoom={13}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapUpdater position={position} />

          <Marker position={position} icon={emergencyIcon}>
            <Popup>
              <strong>Emergency Location</strong>
              <br />
              {location || 'Hindupur, Andhra Pradesh'}
            </Popup>
          </Marker>

          {filteredResources.map(resource => (
            <Marker
              key={resource.id}
              position={[resource.lat, resource.lon]}
              icon={resourceIcon}
            >
              <Popup>
                <strong>{resource.name}</strong>
                <br />
                Type: {resource.type}
                <br />
                Distance: {resource.distance.toFixed(2)} km
                {resource.address && (
                  <>
                    <br />
                    Address: {resource.address}
                  </>
                )}
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      <h3>Nearby Emergency Resources</h3>

      <p>
        Total mapped resources: <strong>{resources.length}</strong>
      </p>

      <select
        className="resource-filter"
        value={filter}
        onChange={event => setFilter(event.target.value)}
      >
        {resourceTypes.map(type => (
          <option key={type} value={type}>
            {type}
          </option>
        ))}
      </select>

      {loadingResources && (
        <p className="map-loading">
          Searching nearby hospitals, police stations and other resources...
        </p>
      )}

      {resourceError && (
        <p className="map-error">{resourceError}</p>
      )}

      {!loadingResources && filteredResources.length === 0 && (
        <p>
          No mapped resources found for this filter. Try another category
          or search again later.
        </p>
      )}

      <div className="resource-list">
        {filteredResources.map(resource => (
          <div className="resource-card" key={resource.id}>
            <h4>{resource.name}</h4>
            <p>Category: {resource.type}</p>
            <p>Distance: {resource.distance.toFixed(2)} km</p>

            {resource.address && (
              <p>Address: {resource.address}</p>
            )}
          </div>
        ))}
      </div>

      <small className="map-disclaimer">
        Map data is provided by OpenStreetMap contributors. Nearby resource
        information may be incomplete or outdated. Always verify emergency
        service details through official sources. This application does not
        dispatch emergency services.
      </small>
    </section>
  )
}

export default EmergencyMap
