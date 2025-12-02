import { useRef, useEffect } from 'react';

export default function MapaPizarra({ ciudades, obstaculos, mejorRuta, poblacion, alHacerClick }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const ANCHO = canvas.width;
    const ALTO = canvas.height;

    // 1. FONDO BLANCO LIMPIO
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, ANCHO, ALTO);
    
    // Grid tenue (cuadricula)
    ctx.strokeStyle = '#f0f0f0';
    ctx.lineWidth = 1;
    for(let i=0; i<ANCHO; i+=40) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,ALTO); ctx.stroke(); }
    for(let i=0; i<ALTO; i+=40) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(ANCHO,i); ctx.stroke(); }

    // 2. DIBUJAR OBSTÁCULOS (ROJO CLARO)
    obstaculos.forEach(obs => {
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.radio, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)'; // Rojo transparente
        ctx.fill();
        ctx.strokeStyle = '#ef4444'; // Rojo solido borde
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Texto
        ctx.fillStyle = '#ef4444';
        ctx.font = '10px Arial';
        ctx.fillText("BLOQUEO", obs.x - 20, obs.y);
    });

    // 3. DIBUJAR "FANTASMAS" (POBLACIÓN INTENTANDO RUTAS)
    // Esto muestra que el algoritmo está trabajando
    if (poblacion && poblacion.length > 0) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.03)'; // Negro MUY transparente (3%)
        ctx.lineWidth = 1;
        
        // Dibujamos solo los primeros 50 para no saturar
        poblacion.slice(0, 50).forEach(ruta => {
            if(ruta.length < 2) return;
            ctx.beginPath();
            ctx.moveTo(ruta[0].x, ruta[0].y);
            for(let i=1; i<ruta.length; i++) ctx.lineTo(ruta[i].x, ruta[i].y);
            ctx.lineTo(ruta[0].x, ruta[0].y); // Cerrar ciclo
            ctx.stroke();
        });
    }

    // 4. DIBUJAR LA MEJOR RUTA (VERDE FUERTE)
    if (mejorRuta && mejorRuta.length > 0) {
        ctx.strokeStyle = '#10b981'; // Verde Esmeralda
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(mejorRuta[0].x, mejorRuta[0].y);
        for(let i=1; i<mejorRuta.length; i++) ctx.lineTo(mejorRuta[i].x, mejorRuta[i].y);
        ctx.lineTo(mejorRuta[0].x, mejorRuta[0].y); // Cerrar ciclo
        ctx.stroke();
    }

    // 5. DIBUJAR CIUDADES (AZUL OSCURO)
    ciudades.forEach((c, idx) => {
        // Sombra
        ctx.beginPath();
        ctx.arc(c.x, c.y+2, 6, 0, 2*Math.PI);
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fill();

        // Punto principal
        ctx.beginPath();
        ctx.arc(c.x, c.y, 6, 0, 2 * Math.PI);
        ctx.fillStyle = '#2563eb'; // Azul
        ctx.fill();
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Etiqueta
        ctx.fillStyle = '#1e3a8a';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`C${idx}`, c.x + 10, c.y - 5);
    });

  }, [ciudades, obstaculos, mejorRuta, poblacion]);

  const manejarClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    alHacerClick(e.clientX - rect.left, e.clientY - rect.top);
  };

  return (
    <canvas 
        ref={canvasRef} 
        width={800} height={500} 
        onClick={manejarClick}
        className="border border-gray-300 rounded shadow-sm bg-white cursor-crosshair"
    />
  );
}