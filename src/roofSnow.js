// Snow lies on the roofs in winter. The roofs of the town are made in many files, but they share
// this one function and with it one program of the graphics card.
export function roofSnow(material, season) {
  material.onBeforeCompile = shader => {
    shader.uniforms.season = season
    shader.fragmentShader = 'uniform vec3 season;\n' + shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.77,.79),season.z*.93);')
  }
}
