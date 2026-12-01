const hues = [0, 20, 40, 55, 75, 100, 125, 145, 165, 185, 200, 215, 235]
const shades = [35, 45, 55, 65]

export const HUE_BASED_COLOR_PALETTE = hues.flatMap(hue =>
    shades.map(lightness => `hsl(${hue} 85% ${lightness}%)`)
)
