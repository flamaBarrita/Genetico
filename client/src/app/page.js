"use client";
import { useState, useRef, useEffect } from 'react';
import MapaPizarra from '../components/MapaPizzarra.js'; // Asegúrate que la ruta sea correcta (Pizarra vs Pizzarra)

const URL_API = process.env.NODE_ENV === 'production' 
    ? 'https://sodoku-api.vercel.app/api/evolve' 
    : 'http://127.0.0.1:8000/api/evolve';

export default function PaginaGenetica() {
  // --- ESTADOS ---
  const [ciudades, setCiudades] = useState([]);
  const [obstaculos, setObstaculos] = useState([]);
  const [modo, setModo] = useState('ciudad'); 
  
  // Datos de evolución
  const [mejorRuta, setMejorRuta] = useState([]);
  const [poblacion, setPoblacion] = useState([]);
  const [distancia, setDistancia] = useState(0);
  const [generacion, setGeneracion] = useState(0);
  
  // Control de Estado
  const [corriendo, setCorriendo] = useState(false);
  const [velocidad, setVelocidad] = useState(100); // NUEVO: Tiempo en ms entre pasos

  // Refs para el bucle (sincronizados)
  const estadoRef = useRef({
      ciudades: [],
      obstaculos: [],
      poblacion: [],
      corriendo: false,
      velocidad: 100 // Guardamos velocidad en ref para leerla dentro del loop
  });

  // Historial para detectar estancamiento
  const historialRef = useRef({
      ultimaDistancia: 0,
      contadorEstancamiento: 0
  });

  // Mantener refs sincronizados con el estado visual
  useEffect(() => {
      estadoRef.current.ciudades = ciudades;
      estadoRef.current.obstaculos = obstaculos;
      estadoRef.current.poblacion = poblacion;
      estadoRef.current.corriendo = corriendo;
      estadoRef.current.velocidad = velocidad;
  }, [ciudades, obstaculos, poblacion, corriendo, velocidad]);

  // --- CLIC EN EL MAPA ---
  const alHacerClickEnMapa = (x, y) => {
      if (corriendo) return;

      if (modo === 'ciudad') {
          const nueva = { id: Date.now(), x, y };
          setCiudades([...ciudades, nueva]);
      } else {
          const radio = 30 + Math.random() * 30;
          const nuevo = { id: Date.now(), x, y, radio };
          setObstaculos([...obstaculos, nuevo]);
      }
      
      // Reiniciar
      limpiarDatos();
  };

  const limpiarDatos = () => {
      setMejorRuta([]);
      setPoblacion([]);
      setGeneracion(0);
      setDistancia(0);
      // Reiniciar contador de estancamiento
      historialRef.current.ultimaDistancia = 0;
      historialRef.current.contadorEstancamiento = 0;
  };

  // --- BUCLE DE EVOLUCION ---
  const pasoEvolutivo = async () => {
      // 1. Verificar si paramos
      if (!estadoRef.current.corriendo) return;
      
      const { ciudades, obstaculos, poblacion, velocidad } = estadoRef.current;
      
      if (ciudades.length < 3) {
          alert("Necesitas al menos 3 ciudades.");
          setCorriendo(false);
          return;
      }

      try {
         // Ajuste dinámico: Si va lento, pedimos 1 gen. Si va rápido, pedimos 10.
         // Esto ayuda a ver el proceso "paso a paso" cuando aumentas el delay.
         const generacionesPorPaso = velocidad > 200 ? 1 : 10;

         const res = await fetch('https://sodoku-api.vercel.app/api/evolve', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  ciudades,
                  obstaculos,
                  poblacion,
                  tamano_poblacion: 50,
                  generaciones_por_paso: generacionesPorPaso 
              })
          });

          if(!res.ok) throw new Error("Error en API");
          
          const data = await res.json();
          
          // --- LÓGICA DE CONVERGENCIA (ESTANCAMIENTO) ---
          const distActual = data.mejor_distancia;
          const distAnterior = historialRef.current.ultimaDistancia;
          
          // Si mejoramos (la distancia bajó)
          if (distActual < distAnterior || distAnterior === 0) {
              historialRef.current.ultimaDistancia = distActual;
              historialRef.current.contadorEstancamiento = 0; // Reiniciamos contador
          } 
          // Si estamos igual
          else {
              historialRef.current.contadorEstancamiento += generacionesPorPaso;
          }

          // CRITERIO DE PARADA: 150 generaciones sin mejorar
          if (historialRef.current.contadorEstancamiento >= 150) {
              setCorriendo(false);
              setMejorRuta(data.mejor_ruta); // Asegurar última actualización
              setPoblacion(data.poblacion);
              alert(`✨ CONVERGENCIA ALCANZADA\nEl algoritmo se detuvo en la generación ${generacion + generacionesPorPaso} porque la ruta no ha mejorado en un tiempo.`);
              return; // Fin del bucle
          }
          // ------------------------------------------------

          // Actualizar UI
          setPoblacion(data.poblacion);
          setMejorRuta(data.mejor_ruta);
          setDistancia(data.mejor_distancia);
          setGeneracion(prev => prev + generacionesPorPaso);

          // CAMBIO CLAVE: Usamos setTimeout en lugar de requestAnimationFrame
          // Esto respeta la variable 'velocidad'
          setTimeout(pasoEvolutivo, velocidad);

      } catch (error) {
          console.error(error);
          setCorriendo(false);
      }
  };

  const iniciar = () => {
      if (ciudades.length < 3) return alert("Faltan ciudades");
      limpiarDatos(); // Limpiar estancamiento anterior
      setCorriendo(true);
      setTimeout(pasoEvolutivo, 100); 
  };

  const detener = () => setCorriendo(false);
  
  const limpiarTodo = () => {
      setCorriendo(false);
      setCiudades([]);
      setObstaculos([]);
      limpiarDatos();
  };

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center p-6 font-sans text-gray-800">
      
      <div className="text-center mb-4">
          <h1 className="text-3xl font-extrabold text-gray-900">Evolución Genética TSP</h1>
          <p className="text-gray-500 text-sm">Ajusta la velocidad para ver el aprendizaje.</p>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-xl border border-gray-200 flex flex-col gap-4 w-full max-w-4xl">
          
          {/* BARRA DE HERRAMIENTAS */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gray-100 rounded-lg">
              
              {/* Modos */}
              <div className="flex bg-white rounded shadow-sm p-1">
                  <button onClick={() => setModo('ciudad')} className={`px-3 py-1 text-sm rounded ${modo==='ciudad' ? 'bg-blue-600 text-white' : 'text-gray-600'}`}>📍 Ciudades</button>
                  <button onClick={() => setModo('obstaculo')} className={`px-3 py-1 text-sm rounded ${modo==='obstaculo' ? 'bg-red-500 text-white' : 'text-gray-600'}`}>⛔ Obstáculos</button>
              </div>

              {/* CONTROL DE VELOCIDAD (NUEVO) */}
              <div className="flex flex-col w-40">
                  <div className="flex justify-between text-xs font-bold text-gray-500 mb-1">
                      <span>Rápido</span>
                      <span>Lento</span>
                  </div>
                  <input 
                    type="range" 
                    min="10" 
                    max="500" 
                    step="10"
                    value={velocidad}
                    onChange={(e) => setVelocidad(Number(e.target.value))}
                    className="w-full h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                  <span className="text-center text-xs text-gray-400">{velocidad}ms delay</span>
              </div>

              {/* Estadísticas */}
              <div className="text-right">
                  <p className="text-xs font-bold text-gray-400">GEN: {generacion}</p>
                  <p className={`text-lg font-mono font-bold ${distancia > 5000 ? 'text-red-500' : 'text-green-600'}`}>
                      {distancia > 5000 ? 'CHOQUE' : distancia.toFixed(0)}
                  </p>
              </div>
          </div>

          {/* Botones */}
          <div className="flex gap-2 justify-center">
              {!corriendo ? (
                  <button onClick={iniciar} className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded font-bold shadow transition">
                      ▶ Iniciar
                  </button>
              ) : (
                  <button onClick={detener} className="bg-yellow-500 hover:bg-yellow-600 text-white px-6 py-2 rounded font-bold shadow transition">
                      ⏸ Pausar
                  </button>
              )}
              <button onClick={limpiarTodo} className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-50 font-medium transition">
                  🗑 Borrar Todo
              </button>
          </div>

          <MapaPizarra 
              ciudades={ciudades}
              obstaculos={obstaculos}
              mejorRuta={mejorRuta}
              poblacion={poblacion}
              alHacerClick={alHacerClickEnMapa}
          />
      </div>
    </main>
  );
}