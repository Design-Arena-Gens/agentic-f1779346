'use client'

import { useState, useEffect, useRef } from 'react'

export default function CosmicDrift() {
  const canvasRef = useRef(null)
  const [gameState, setGameState] = useState('start') // start, playing, gameover
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(0)

  const gameRef = useRef({
    player: { x: 50, y: 250, size: 20, trail: [] },
    asteroids: [],
    stars: [],
    particles: [],
    frame: 0,
    speed: 2,
    keys: {}
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const game = gameRef.current

    // Initialize stars
    for (let i = 0; i < 150; i++) {
      game.stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2,
        speed: Math.random() * 0.5 + 0.2
      })
    }

    // Handle keyboard
    const handleKeyDown = (e) => {
      game.keys[e.key] = true
      if (e.key === ' ' && gameState !== 'playing') {
        startGame()
      }
    }

    const handleKeyUp = (e) => {
      game.keys[e.key] = false
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    const startGame = () => {
      setGameState('playing')
      setScore(0)
      game.player.x = 50
      game.player.y = canvas.height / 2
      game.player.trail = []
      game.asteroids = []
      game.particles = []
      game.speed = 2
      game.frame = 0
    }

    const spawnAsteroid = () => {
      const size = Math.random() * 40 + 20
      game.asteroids.push({
        x: canvas.width + size,
        y: Math.random() * (canvas.height - size * 2) + size,
        size: size,
        speed: game.speed + Math.random() * 2,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.1
      })
    }

    const createParticles = (x, y, color) => {
      for (let i = 0; i < 20; i++) {
        game.particles.push({
          x: x,
          y: y,
          vx: (Math.random() - 0.5) * 8,
          vy: (Math.random() - 0.5) * 8,
          life: 1,
          color: color
        })
      }
    }

    const checkCollision = (asteroid) => {
      const dx = asteroid.x - game.player.x
      const dy = asteroid.y - game.player.y
      const distance = Math.sqrt(dx * dx + dy * dy)
      return distance < (asteroid.size + game.player.size) / 2
    }

    const animate = () => {
      ctx.fillStyle = 'rgba(10, 5, 30, 1)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Draw stars
      game.stars.forEach(star => {
        star.x -= star.speed * (gameState === 'playing' ? game.speed / 2 : 0.5)
        if (star.x < 0) star.x = canvas.width

        ctx.fillStyle = `rgba(255, 255, 255, ${star.size / 2})`
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2)
        ctx.fill()
      })

      if (gameState === 'playing') {
        game.frame++

        // Spawn asteroids
        if (game.frame % 60 === 0) {
          spawnAsteroid()
        }

        // Increase difficulty
        if (game.frame % 300 === 0) {
          game.speed += 0.3
        }

        // Player movement
        if (game.keys['ArrowUp'] || game.keys['w']) {
          game.player.y = Math.max(game.player.size, game.player.y - 5)
        }
        if (game.keys['ArrowDown'] || game.keys['s']) {
          game.player.y = Math.min(canvas.height - game.player.size, game.player.y + 5)
        }
        if (game.keys['ArrowLeft'] || game.keys['a']) {
          game.player.x = Math.max(game.player.size, game.player.x - 4)
        }
        if (game.keys['ArrowRight'] || game.keys['d']) {
          game.player.x = Math.min(canvas.width - game.player.size, game.player.x + 4)
        }

        // Update trail
        game.player.trail.push({ x: game.player.x, y: game.player.y })
        if (game.player.trail.length > 15) {
          game.player.trail.shift()
        }

        // Draw trail
        game.player.trail.forEach((pos, i) => {
          const alpha = i / game.player.trail.length
          const size = (i / game.player.trail.length) * game.player.size
          ctx.fillStyle = `rgba(100, 200, 255, ${alpha * 0.5})`
          ctx.beginPath()
          ctx.arc(pos.x, pos.y, size, 0, Math.PI * 2)
          ctx.fill()
        })

        // Draw player
        ctx.save()
        ctx.translate(game.player.x, game.player.y)
        ctx.fillStyle = '#00ffff'
        ctx.shadowBlur = 20
        ctx.shadowColor = '#00ffff'
        ctx.beginPath()
        ctx.moveTo(game.player.size, 0)
        ctx.lineTo(-game.player.size, -game.player.size / 2)
        ctx.lineTo(-game.player.size / 2, 0)
        ctx.lineTo(-game.player.size, game.player.size / 2)
        ctx.closePath()
        ctx.fill()
        ctx.restore()

        // Update and draw asteroids
        for (let i = game.asteroids.length - 1; i >= 0; i--) {
          const asteroid = game.asteroids[i]
          asteroid.x -= asteroid.speed
          asteroid.rotation += asteroid.rotationSpeed

          if (asteroid.x + asteroid.size < 0) {
            game.asteroids.splice(i, 1)
            setScore(s => s + 10)
            continue
          }

          if (checkCollision(asteroid)) {
            createParticles(game.player.x, game.player.y, '#00ffff')
            createParticles(asteroid.x, asteroid.y, '#ff6b6b')
            setGameState('gameover')
            if (score > highScore) {
              setHighScore(score)
            }
          }

          // Draw asteroid
          ctx.save()
          ctx.translate(asteroid.x, asteroid.y)
          ctx.rotate(asteroid.rotation)
          ctx.fillStyle = '#ff6b6b'
          ctx.shadowBlur = 15
          ctx.shadowColor = '#ff6b6b'
          ctx.beginPath()
          for (let j = 0; j < 8; j++) {
            const angle = (j / 8) * Math.PI * 2
            const radius = asteroid.size / 2 * (0.8 + Math.random() * 0.4)
            const x = Math.cos(angle) * radius
            const y = Math.sin(angle) * radius
            if (j === 0) {
              ctx.moveTo(x, y)
            } else {
              ctx.lineTo(x, y)
            }
          }
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
      }

      // Update and draw particles
      for (let i = game.particles.length - 1; i >= 0; i--) {
        const p = game.particles[i]
        p.x += p.vx
        p.y += p.vy
        p.vx *= 0.98
        p.vy *= 0.98
        p.life -= 0.02

        if (p.life <= 0) {
          game.particles.splice(i, 1)
          continue
        }

        ctx.fillStyle = p.color.replace(')', `, ${p.life})`)
        ctx.beginPath()
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2)
        ctx.fill()
      }

      // Draw score
      ctx.shadowBlur = 0
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 24px monospace'
      ctx.fillText(`Score: ${score}`, 20, 40)
      ctx.fillText(`High: ${highScore}`, 20, 70)

      // Draw UI overlays
      if (gameState === 'start') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        ctx.fillStyle = '#00ffff'
        ctx.font = 'bold 60px monospace'
        ctx.textAlign = 'center'
        ctx.shadowBlur = 20
        ctx.shadowColor = '#00ffff'
        ctx.fillText('COSMIC DRIFT', canvas.width / 2, canvas.height / 2 - 50)

        ctx.shadowBlur = 0
        ctx.fillStyle = '#ffffff'
        ctx.font = '24px monospace'
        ctx.fillText('Press SPACE to start', canvas.width / 2, canvas.height / 2 + 20)
        ctx.font = '18px monospace'
        ctx.fillText('Use WASD or Arrow Keys to move', canvas.width / 2, canvas.height / 2 + 60)
        ctx.textAlign = 'left'
      }

      if (gameState === 'gameover') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        ctx.fillStyle = '#ff6b6b'
        ctx.font = 'bold 60px monospace'
        ctx.textAlign = 'center'
        ctx.shadowBlur = 20
        ctx.shadowColor = '#ff6b6b'
        ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 50)

        ctx.shadowBlur = 0
        ctx.fillStyle = '#ffffff'
        ctx.font = '30px monospace'
        ctx.fillText(`Final Score: ${score}`, canvas.width / 2, canvas.height / 2 + 20)
        ctx.font = '24px monospace'
        ctx.fillText('Press SPACE to restart', canvas.width / 2, canvas.height / 2 + 70)
        ctx.textAlign = 'left'
      }

      requestAnimationFrame(animate)
    }

    animate()

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [gameState, score, highScore])

  return (
    <canvas
      ref={canvasRef}
      style={{
        display: 'block',
        background: '#0a051e',
        cursor: 'none'
      }}
    />
  )
}
