export const skies = ['clear', 'overcast', 'rain', 'snow', 'mist']
export const periods = ['morning', 'daytime', 'evening', 'night']

export function readConditions(params) {
  const sky = params.get('sky') || params.get('weather')
  const time = params.get('time')
  return {
    weather: skies.includes(sky) ? sky : 'clear',
    timeOfDay: periods.includes(time) ? time : 'daytime',
  }
}

export function shareConditions(params, { weather, timeOfDay }) {
  params.delete('weather')
  if (weather === 'clear') params.delete('sky')
  else params.set('sky', weather)
  if (timeOfDay === 'daytime') params.delete('time')
  else params.set('time', timeOfDay)
}

