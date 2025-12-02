"use client";
import { useState, useRef, useEffect } from 'react';
import MapaPizarra from '../components/MapaPizzarra.js';

// Ajustar URL según entorno
const URL_API = process.env.NODE_ENV === 'production' 
    ? '/api/evolve' 
    : 'http://127.0.0.1:8000/api/evolve';

export default function PaginaGenetica() {
  // --- ESTADOS ---
  const [ciudades, setCiudades] = useState([]);
  const [obstaculos, setObstaculos] = useState([]);
  
  // Modos: 'ciudad' (agregar ciudades) o 'obstaculo' (agregar circulos rojos)
  const [modo, setModo] = useState('ciudad'); 
  
  // Datos de evolución
  const [mejorRuta, setMejorRuta] = useState([]);
  const [poblacion, setPoblacion] = useState([]);
  const [distancia, setDistancia] = useState(0);
  const [generacion, setGeneracion] = useState(0);
  
  const [corriendo, setCorriendo] = useState(false);

  // Refs para el bucle (para tener acceso a los valores más recientes)
  const estadoRef = useRef({
      ciudades: [],
      obstaculos: [],
      poblacion: [],
      corriendo: false
  });

  // Mantener refs sincronizados
  useEffect(() => {
      estadoRef.current.ciudades = ciudades;
      estadoRef.current.obstaculos = obstaculos;
      estadoRef.current.poblacion = poblacion;
      estadoRef.current.corriendo = corriendo;
  }, [ciudades, obstaculos, poblacion, corriendo]);

  // --- LOGICA DE CLIC EN EL MAPA ---
  const alHacerClickEnMapa = (x, y) => {
      if (corriendo) return; // No editar mientras corre

      if (modo === 'ciudad') {
          const nueva = { id: Date.now(), x, y };
          setCiudades([...ciudades, nueva]);
      } else {
          // Obstaculo con radio aleatorio entre 30 y 60
          const radio = 30 + Math.random() * 30;
          const nuevo = { id: Date.now(), x, y, radio };
          setObstaculos([...obstaculos, nuevo]);
      }
      
      // Reiniciar resultados si cambiamos el mapa
      setMejorRuta([]);
      setPoblacion([]);
      setGeneracion(0);
      setDistancia(0);
  };

  // --- BUCLE DE EVOLUCION ---
  const pasoEvolutivo = async () => {
      // Verificar si debemos parar
      if (!estadoRef.current.corriendo) return;
      
      const { ciudades, obstaculos, poblacion } = estadoRef.current;
      
      if (ciudades.length < 3) {
          alert("Necesitas al menos 3 ciudades.");
          setCorriendo(false);
          return;
      }

      try {
          const res = await fetch(URL_API, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  ciudades,
                  obstaculos,
                  poblacion, // Enviamos población actual para que siga evolucionando
                  tamano_poblacion: 50
              })
          });

          if(!res.ok) throw new Error("Error en API");
          
          const data = await res.json();
          
          // Actualizar UI
          setPoblacion(data.poblacion);
          setMejorRuta(data.mejor_ruta);
          setDistancia(data.mejor_distancia);
          setGeneracion(prev => prev + 10); // El backend hace 10 pasos por llamada

          // Programar siguiente paso (animación fluida)
          requestAnimationFrame(pasoEvolutivo);

      } catch (error) {
          console.error(error);
          setCorriendo(false);
      }
  };

  const iniciar = () => {
      setCorriendo(true);
      // Disparamos el primer paso, el resto se llama recursivamente
      setTimeout(pasoEvolutivo, 100); 
  };

  const detener = () => setCorriendo(false);
  
  const limpiar = () => {
      setCorriendo(false);
      setCiudades([]);
      setObstaculos([]);
      setMejorRuta([]);
      setPoblacion([]);
      setGeneracion(0);
      setDistancia(0);
  };

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center p-8 font-sans text-gray-800">
      
      {/* HEADER */}
      <div className="text-center mb-6">
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Evolución Genética TSP</h1>
          <p className="text-gray-500 mt-2">Dibuja ciudades y obstáculos. La IA encontrará el camino más corto sin chocar.</p>
      </div>

      {/* CONTENEDOR PRINCIPAL */}
      <div className="bg-white p-2 rounded-xl shadow-xl border border-gray-200 flex flex-col gap-4">
          
          {/* BARRA DE HERRAMIENTAS */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gray-100 rounded-lg">
              
              {/* Selector de Modo */}
              <div className="flex bg-white rounded-md shadow-sm p-1">
                  <button 
                    onClick={() => setModo('ciudad')}
                    className={`px-4 py-2 rounded text-sm font-medium transition ${modo==='ciudad' ? 'bg-blue-600 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    📍 Poner Ciudades
                  </button>
                  <button 
                    onClick={() => setModo('obstaculo')}
                    className={`px-4 py-2 rounded text-sm font-medium transition ${modo==='obstaculo' ? 'bg-red-500 text-white shadow' : 'text-gray-600 hover:bg-gray-50'}`}
                  >
                    ⛔ Poner Obstáculos
                  </button>
              </div>

              {/* Estadísticas */}
              <div className="flex gap-6 text-sm">
                  <div>
                      <span className="block text-gray-400 text-xs font-bold uppercase">Generación</span>
                      <span className="font-mono text-xl font-bold">{generacion}</span>
                  </div>
                  <div>
                      <span className="block text-gray-400 text-xs font-bold uppercase">Distancia</span>
                      <span className={`font-mono text-xl font-bold ${distancia > 10000 ? 'text-red-500' : 'text-green-600'}`}>
                          {distancia > 10000 ? 'INFINITA (Choque)' : distancia.toFixed(0)}
                      </span>
                  </div>
              </div>

              {/* Controles Play/Stop */}
              <div className="flex gap-2">
                  {!corriendo ? (
                      <button onClick={iniciar} className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-bold shadow transition flex items-center gap-2">
                          ▶ Iniciar Evolución
                      </button>
                  ) : (
                      <button onClick={detener} className="bg-yellow-500 hover:bg-yellow-600 text-white px-6 py-2 rounded-lg font-bold shadow transition">
                          ⏸ Pausar
                      </button>
                  )}
                  <button onClick={limpiar} className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 font-medium transition">
                      🗑 Borrar Todo
                  </button>
              </div>
          </div>

          {/* EL MAPA CANVAS */}
          <MapaPizarra 
              ciudades={ciudades}
              obstaculos={obstaculos}
              mejorRuta={mejorRuta}
              poblacion={poblacion}
              alHacerClick={alHacerClickEnMapa}
          />
          
          <div className="px-4 pb-2 text-xs text-gray-400 text-center">
              Tip: Coloca obstáculos GRANDES entre las ciudades para obligar al algoritmo a curvarse.
          </div>
      </div>
    </main>
  );
}