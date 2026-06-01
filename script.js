import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    getDocs, 
    addDoc, 
    updateDoc, 
    deleteDoc, 
    doc,
    query,
    orderBy
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCKAHlvMUxgS6vAF_t0s26PFNM5p2wUq8Y",
    authDomain: "mialmaceninventario.firebaseapp.com",
    projectId: "mialmaceninventario",
    storageBucket: "mialmaceninventario.firebasestorage.app",
    messagingSenderId: "301523855575",
    appId: "1:301523855575:web:446095e884c69ecacc2892"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const productosRef = collection(db, "productos");
const pedidosRef = collection(db, "pedidos");
const entregasRef = collection(db, "entregas");
const solicitudesRef = collection(db, "solicitudes");
const areasRef = collection(db, "areas");

let productos = [];
let pedidos = [];
let editandoId = null;
let categoriaActiva = "todos";
let productoCount = 1;

// DOM Elements
const tableBody = document.getElementById('tableBody');
const searchInput = document.getElementById('searchInput');
const leyendaContainer = document.getElementById('leyendaContainer');

// Formulario
const form = document.getElementById('productForm');
const nameInput = document.getElementById('productName');
const categorySelect = document.getElementById('productCategory');
const subcategoriaSelect = document.getElementById('productSubcategoria');
const ubicacionInput = document.getElementById('productUbicacion');
const unidadInput = document.getElementById('productUnidad');
const loteInput = document.getElementById('productLote');
const stockMinimoInput = document.getElementById('productStockMinimo');
const stockInput = document.getElementById('productStock');
const fechaVencInput = document.getElementById('productFechaVenc');
const observacionSelect = document.getElementById('productObservacion');
const cancelBtn = document.getElementById('cancelBtn');

// Sección Solicitar Pedido
const modalSearchInput2 = document.getElementById('modalSearchInput2');
const quienEntrega2 = document.getElementById('quienEntrega2');
const quienSolicita2 = document.getElementById('quienSolicita2');
const areaDestino2 = document.getElementById('areaDestino2');
const fechaPedido2 = document.getElementById('fechaPedido2');
const listaProductosSeccion = document.getElementById('listaProductosSeccion');
const btnGenerarPedidoSeccion = document.getElementById('btnGenerarPedidoSeccion');

// Historial
const historialContainer = document.getElementById('historialContainer');

function obtenerSubcategoriaPorNombre(nombre) {
    const nombreUpper = (nombre || "").toUpperCase();
    if (nombreUpper.includes("ALCOHOL")) return "ASEPSIA";
    if (nombreUpper.includes("AGUJAS") || nombreUpper.includes("ALGODÓN") || nombreUpper.includes("ESPARADRAPOS") || nombreUpper.includes("TUBOS") || nombreUpper.includes("LIGADURAS")) return "TOMA DE MUESTRA";
    if (nombreUpper.includes("PAPEL") || nombreUpper.includes("JABON")) return "LAVADO DE MANOS";
    if (nombreUpper.includes("TIP")) return "PUNTERAS";
    if (nombreUpper.includes("BUCKET") || nombreUpper.includes("PESAS") || nombreUpper.includes("GUANTES TERMICOS") || nombreUpper.includes("TACHOS") || nombreUpper.includes("FILTRO") || nombreUpper.includes("LIBROS")) return "OTROS";
    if (nombreUpper.includes("CRIOVIAL") || nombreUpper.includes("TUBOS DE VIDRIO") || nombreUpper.includes("CASSETTE") || nombreUpper.includes("PARAFILM") || nombreUpper.includes("SUERO") || nombreUpper.includes("LANCETAS") || nombreUpper.includes("MICROCUVETTES")) return "INSUMOS VARIOS";
    if (nombreUpper.includes("GUANTES") || nombreUpper.includes("MANDIL") || nombreUpper.includes("MASCARILLAS") || nombreUpper.includes("LENTES")) return "EPP";
    if (nombreUpper.includes("BOLSAS")) return "BOLSAS BIOLÓGICAS";
    if (nombreUpper.includes("LISANTE") || nombreUpper.includes("DIL A")) return "REACTIVOS";
    if (nombreUpper.includes("CLEANSER")) return "SOL. DE LIMPIEZA";
    if (nombreUpper.includes("CBC-DH")) return "QC DE HG";
    if (nombreUpper.includes("CONTROL") || nombreUpper.includes("IH-QC")) return "CONTROLES";
    if (nombreUpper.includes("DILUENT")) return "DILUYENTE";
    if (nombreUpper.includes("ANTI") || nombreUpper.includes("DIACEL") || nombreUpper.includes("BOVINE") || nombreUpper.includes("NOVACLONE") || nombreUpper.includes("DIACELL") || nombreUpper.includes("TARJETAS")) return "ANTI-SUEROS";
    if (nombreUpper.includes("BOLSAS DE REGALO") || nombreUpper.includes("LAPICEROS") || nombreUpper.includes("POLOS") || nombreUpper.includes("LLAVEROS") || nombreUpper.includes("LIBRETAS") || nombreUpper.includes("TOMATODOS") || nombreUpper.includes("GORROS")) return "MERCH SOUVENIERS";
    if (nombreUpper.includes("PULP") || nombreUpper.includes("GATORADE") || nombreUpper.includes("ELECTROLIGHT") || nombreUpper.includes("GALLETAS") || nombreUpper.includes("AGUA")) return "REFRIGERIOS";
    return "OTROS";
}

function getClaseSubcategoria(subcategoria) {
    const claseMap = {
        "ASEPSIA": "subcat-asepsia", "TOMA DE MUESTRA": "subcat-toma-muestra",
        "LAVADO DE MANOS": "subcat-lavado-manos", "PUNTERAS": "subcat-punteras",
        "OTROS": "subcat-otros", "INSUMOS VARIOS": "subcat-insumos-varios",
        "EPP": "subcat-epp", "BOLSAS BIOLÓGICAS": "subcat-bolsas",
        "REACTIVOS": "subcat-reactivos", "SOL. DE LIMPIEZA": "subcat-limpieza",
        "QC DE HG": "subcat-qc", "CONTROLES": "subcat-controles",
        "DILUYENTE": "subcat-diluyente", "ANTI-SUEROS": "subcat-antisueros",
        "MERCH SOUVENIERS": "subcat-merch", "REFRIGERIOS": "subcat-refrigerios"
    };
    return claseMap[subcategoria] || "";
}

function mostrarLeyenda(categoria) {
    if (categoria === "todos" || categoria === "OFICINA") {
        if (leyendaContainer) leyendaContainer.style.display = "none";
        return;
    }
    const leyendas = {
        INSUMO: [
            { nombre: "ASEPSIA", color: "#eff6ff" }, { nombre: "TOMA DE MUESTRA", color: "#f0fdf4" },
            { nombre: "LAVADO DE MANOS", color: "#fefce8" }, { nombre: "PUNTERAS", color: "#fff7ed" },
            { nombre: "OTROS", color: "#f9fafb" }, { nombre: "INSUMOS VARIOS", color: "#faf5ff" },
            { nombre: "EPP", color: "#fdf2f8" }, { nombre: "BOLSAS BIOLÓGICAS", color: "#fffbeb" }
        ],
        HEMOGRAMA: [
            { nombre: "REACTIVOS", color: "#ecfdf5" }, { nombre: "SOL. DE LIMPIEZA", color: "#f0f9ff" },
            { nombre: "QC DE HG", color: "#fffbeb" }
        ],
        IH: [
            { nombre: "CONTROLES", color: "#f5f3ff" }, { nombre: "DILUYENTE", color: "#ecfeff" },
            { nombre: "ANTI-SUEROS", color: "#fff1f2" }
        ],
        CAMPAÑA: [
            { nombre: "MERCH SOUVENIERS", color: "#fdf2f8" }, { nombre: "REFRIGERIOS", color: "#ecfdf5" }
        ]
    };
    const items = leyendas[categoria];
    if (!items || !leyendaContainer) return;
    let html = `<div class="leyenda-container"><div class="leyenda-titulo"><i class="fas fa-palette"></i> SUBCATEGORÍAS - ${categoria}:</div><div class="leyenda-items">`;
    items.forEach(item => { html += `<div class="leyenda-item"><div class="leyenda-color" style="background: ${item.color}; border: 1px solid #ccc;"></div><span>${item.nombre}</span></div>`; });
    html += `</div></div>`;
    leyendaContainer.innerHTML = html;
    leyendaContainer.style.display = "block";
}

async function cargarProductos() {
    try {
        const snapshot = await getDocs(productosRef);
        productos = [];
        snapshot.forEach(doc => { productos.push({ id: doc.id, ...doc.data() }); });
        renderizarTabla();
        actualizarEstadisticas();
        if (listaProductosSeccion) cargarProductosEnSeccionPedido();
    } catch (error) {
        console.error("Error:", error);
        if (tableBody) tableBody.innerHTML = '<tr class="empty-row"><td colspan="11">❌ Error al conectar con Firebase.</td></tr>';
    }
}

async function cargarPedidos() {
    try {
        const q = query(pedidosRef, orderBy("fecha", "desc"));
        const snapshot = await getDocs(q);
        pedidos = [];
        snapshot.forEach(doc => { pedidos.push({ id: doc.id, ...doc.data() }); });
        mostrarHistorial();
    } catch (error) { console.error("Error cargando pedidos:", error); }
}

function generarPDF(pedido, tipo) {
    const contenido = `<html><head><title>Pedido - ${pedido.fecha}</title><style>
        body{font-family:'Poppins',Arial,sans-serif;margin:40px;color:#1e293b;}
        .header{text-align:center;margin-bottom:30px;padding-bottom:20px;border-bottom:3px solid #c0392b;}
        .logo{color:#0a2b4e;font-size:24px;font-weight:bold;}.logo span{color:#c0392b;}
        .hospital{font-size:12px;color:#64748b;}
        .titulo-pedido{background:#0a2b4e;color:white;padding:10px;text-align:center;margin:20px 0;border-radius:8px;}
        .info-pedido{margin:20px 0;padding:15px;background:#f8fafc;border-radius:8px;}
        .info-row{margin:8px 0;display:flex;}.info-label{font-weight:600;width:120px;}
        table{width:100%;border-collapse:collapse;margin:20px 0;}
        th{background:#e2e8f0;padding:10px;text-align:left;}
        td{padding:8px 10px;border-bottom:1px solid #e2e8f0;}
        .total{text-align:right;font-weight:bold;margin-top:20px;padding-top:10px;border-top:2px solid #e2e8f0;}
        .footer{margin-top:40px;text-align:center;font-size:10px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:20px;}
    </style></head><body>
        <div class="header"><div class="logo">HOSPITAL NACIONAL <span>DOS DE MAYO</span></div><div class="hospital">Banco de Sangre - Servicio de Inventario</div></div>
        <div class="titulo-pedido"><h2>${tipo === 'solicitud' ? 'SOLICITUD DE PEDIDO' : 'REGISTRO DE PEDIDO'}</h2></div>
        <div class="info-pedido">
            <div class="info-row"><div class="info-label">📅 Fecha:</div><div>${pedido.fecha || new Date().toISOString().slice(0, 10)}</div></div>
            <div class="info-row"><div class="info-label">👤 Entregó:</div><div>${escapeHtml(pedido.quienEntrega || 'N/E')}</div></div>
            <div class="info-row"><div class="info-label">👥 Solicitó:</div><div>${escapeHtml(pedido.quienSolicita || 'N/E')}</div></div>
            <div class="info-row"><div class="info-label">📍 Destino:</div><div>${escapeHtml(pedido.areaDestino || 'N/E')}</div></div>
        </div>
        <h3>Productos solicitados:</h3>
        <table><thead><tr><th>Cantidad</th><th>Producto</th><th>Unidad</th><th>Stock disponible</th></tr></thead><tbody>
        ${pedido.productos.map(prod => `<tr><td>${prod.cantidad}</td><td>${escapeHtml(prod.nombre)}</td><td>${escapeHtml(prod.unidad || 'UND')}</td><td>${prod.stockDisponible || 'N/A'}</td></tr>`).join('')}
        </tbody></table>
        <div class="total">Total de unidades solicitadas: ${pedido.productos.reduce((sum, p) => sum + p.cantidad, 0)} unidades</div>
        <div class="footer"><p>Este documento es una solicitud formal de pedido.</p><p>Hospital Nacional Dos de Mayo - Banco de Sangre</p></div>
    </body></html>`;
    const ventana = window.open('', '_blank');
    ventana.document.write(contenido);
    ventana.document.close();
    ventana.print();
}

function mostrarHistorial() {
    if (!historialContainer) return;
    if (pedidos.length === 0) {
        historialContainer.innerHTML = '<p>📭 No hay pedidos registrados</p>';
        return;
    }
    let html = `<table class="tabla-historial"><thead><tr><th>Fecha</th><th>Entregó</th><th>Solicitó</th><th>Destino</th><th>Productos</th><th>Total</th><th>PDF</th></tr></thead><tbody>`;
    pedidos.forEach(p => {
        let productosHtml = '<div class="detalle-pedido">';
        if (p.productos) { p.productos.forEach(prod => { productosHtml += `• ${prod.nombre}: ${prod.cantidad} ${prod.unidad || 'UND'}<br>`; }); }
        productosHtml += '</div>';
        const total = p.productos ? p.productos.reduce((sum, prod) => sum + prod.cantidad, 0) : 0;
        html += `<tr><td>${p.fecha || ''}</td><td>${escapeHtml(p.quienEntrega || 'N/E')}</td><td>${escapeHtml(p.quienSolicita || 'N/E')}</td><td>${escapeHtml(p.areaDestino || 'N/E')}</td><td>${productosHtml}</td><td><strong>${total}</strong> und</td><td><button class="btn-pdf" data-id="${p.id}"><i class="fas fa-file-pdf"></i> PDF</button></td></tr>`;
    });
    html += `</tbody></table>`;
    historialContainer.innerHTML = html;
    document.querySelectorAll('.btn-pdf').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.getAttribute('data-id');
            const pedido = pedidos.find(p => p.id === id);
            if (pedido) generarPDF(pedido, 'historial');
        });
    });
}

async function guardarProducto(event) {
    event.preventDefault();
    
    // Obtener valores del formulario
    const nombre = nameInput.value.trim();
    const categoria = categorySelect.value;
    const subcategoria = subcategoriaSelect ? subcategoriaSelect.value : obtenerSubcategoriaPorNombre(nombre);
    const ubicacion = ubicacionInput.value.trim();
    const unidad = unidadInput.value.trim();
    const lote = loteInput.value.trim();
    const stockMinimo = parseInt(stockMinimoInput.value) || 1;
    const stock = parseInt(stockInput.value) || 0;
    const fechaVenc = fechaVencInput.value || "";
    const observacion = observacionSelect.value;
    
    if (!nombre) return alert("⚠️ El nombre del producto es obligatorio");
    
    const productoData = { nombre, categoria, subcategoria, ubicacion, unidad, lote, stockMinimo, stock, fechaVenc, observacion };
    
    try {
        if (editandoId) {
            await updateDoc(doc(db, "productos", editandoId), productoData);
            editandoId = null;
            alert("✅ Producto actualizado correctamente");
        } else {
            await addDoc(productosRef, productoData);
            alert("✅ Producto guardado correctamente");
        }
        form.reset();
        cancelarEdicion();
        await cargarProductos();
    } catch (error) {
        console.error("Error:", error);
        alert("❌ Error al guardar");
    }
}

async function eliminarProducto(id) {
    if (confirm("¿Eliminar este producto?")) {
        await deleteDoc(doc(db, "productos", id));
        await cargarProductos();
    }
}

function editarProducto(producto) {
    // Cambiar a sección registrar
    const menuItem = document.querySelector('.menu-item[data-opcion="registrar"]');
    if (menuItem) menuItem.click();
    
    // Cambiar a subpestaña de editar
    const subTabs = document.querySelectorAll('.sub-tab-btn');
    const subsecciones = document.querySelectorAll('.subseccion');
    subTabs.forEach(t => t.classList.remove('active'));
    subsecciones.forEach(sec => sec.classList.remove('active'));
    const editarTab = document.querySelector('.sub-tab-btn[data-subtab="editar"]');
    const editarSeccion = document.getElementById('subseccionEditar');
    if (editarTab) editarTab.classList.add('active');
    if (editarSeccion) editarSeccion.classList.add('active');
    
    // Cargar datos del producto en el formulario
    nameInput.value = producto.nombre || '';
    categorySelect.value = producto.categoria || 'INSUMO';
    if (subcategoriaSelect) subcategoriaSelect.value = producto.subcategoria || obtenerSubcategoriaPorNombre(producto.nombre);
    ubicacionInput.value = producto.ubicacion || '';
    unidadInput.value = producto.unidad || '';
    loteInput.value = producto.lote || '';
    stockMinimoInput.value = producto.stockMinimo || 1;
    stockInput.value = producto.stock || 0;
    fechaVencInput.value = producto.fechaVenc || '';
    observacionSelect.value = producto.observacion || 'VIGENTE';
    editandoId = producto.id;
    
    const btn = document.querySelector('#productForm button[type="submit"]');
    if (btn) btn.innerHTML = '<i class="fas fa-pen"></i> Actualizar';
}

function cancelarEdicion() {
    form.reset();
    editandoId = null;
    const btn = document.querySelector('#productForm button[type="submit"]');
    if (btn) btn.innerHTML = '<i class="fas fa-save"></i> Guardar';
}

function renderizarTabla() {
    if (!tableBody) return;
    const busqueda = searchInput ? searchInput.value.toLowerCase() : '';
    let filtrados = productos.filter(p => {
        if (categoriaActiva !== "todos" && p.categoria !== categoriaActiva) return false;
        return true;
    });
    if (busqueda) {
        filtrados = filtrados.filter(p =>
            (p.nombre || "").toLowerCase().includes(busqueda) ||
            (p.lote || "").toLowerCase().includes(busqueda) ||
            (p.ubicacion || "").toLowerCase().includes(busqueda)
        );
    }
    const filteredCountSpan = document.getElementById('filteredCount');
    if (filteredCountSpan) filteredCountSpan.innerText = filtrados.length;
    
    if (filtrados.length === 0) {
        tableBody.innerHTML = '<tr class="empty-row"><td colspan="11">📭 No se encontraron productos<\/td><\/tr>';
        return;
    }
    
    let html = '';
    filtrados.forEach(p => {
        const subcategoria = p.subcategoria || obtenerSubcategoriaPorNombre(p.nombre);
        const claseFila = getClaseSubcategoria(subcategoria);
        let badgeClass = '';
        if (p.observacion === 'VIGENTE') badgeClass = 'vigente';
        else if (p.observacion === 'POR VENCER') badgeClass = 'porvencer';
        else if (p.observacion === 'VENCIDO') badgeClass = 'vencido';
        else badgeClass = 'sf';
        let fechaMostrar = p.fechaVenc ? p.fechaVenc : 'S/F';
        html += `<tr class="${claseFila}">
            <td><strong>${escapeHtml(p.nombre || '')}</strong><\/td>
            <td>${escapeHtml(p.lote || '')}<\/td>
            <td>${escapeHtml(p.categoria || '')}<\/td>
            <td>${escapeHtml(subcategoria)}<\/td>
            <td>${escapeHtml(p.ubicacion || '')}<\/td>
            <td>${escapeHtml(p.unidad || '')}<\/td>
            <td><strong>${p.stock || 0}<\/strong><\/td>
            <td>${p.stockMinimo || 1}<\/td>
            <td>${escapeHtml(fechaMostrar)}<\/td>
            <td><span class="badge ${badgeClass}">${p.observacion || 'S/F'}</span><\/td>
            <td class="action-icons">
                <i class="fas fa-edit" onclick='window.editarProducto(${JSON.stringify(p)})'><\/i>
                <i class="fas fa-trash-alt" onclick="window.eliminarProducto('${p.id}')"><\/i>
            <\/td>
        <\/tr>`;
    });
    tableBody.innerHTML = html;
}

function escapeHtml(str) { if (!str) return ''; return str.replace(/[&<>]/g, m => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[m])); }

function actualizarEstadisticas() {
    const totalUnidades = productos.reduce((sum, p) => sum + (p.stock || 0), 0);
    const totalItemsSpan = document.getElementById('totalItemsCount');
    const totalProductsSpan = document.getElementById('totalProductsCount');
    if (totalItemsSpan) totalItemsSpan.innerText = totalUnidades;
    if (totalProductsSpan) totalProductsSpan.innerText = productos.length;
}

function setupTabs() {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            categoriaActiva = tab.getAttribute('data-categoria');
            if (categoriaActiva !== "todos") mostrarLeyenda(categoriaActiva);
            else if (leyendaContainer) leyendaContainer.style.display = "none";
            renderizarTabla();
        });
    });
}

function setupMenu() {
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
        item.addEventListener('click', () => {
            const opcion = item.getAttribute('data-opcion');
            const secciones = document.querySelectorAll('.seccion');
            secciones.forEach(sec => sec.classList.remove('active'));
            menuItems.forEach(mi => mi.classList.remove('active'));
            item.classList.add('active');
            const seccionActiva = document.getElementById(`seccion${opcion.charAt(0).toUpperCase() + opcion.slice(1)}`);
            if (seccionActiva) seccionActiva.classList.add('active');
            if (opcion === 'historial') cargarPedidos();
            if (opcion === 'solicitar') {
                if (listaProductosSeccion) cargarProductosEnSeccionPedido();
                if (fechaPedido2) fechaPedido2.value = new Date().toISOString().slice(0, 10);
            }
        });
    });
}

function setupSubTabs() {
    const subTabs = document.querySelectorAll('.sub-tab-btn');
    subTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            subTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const subTabId = tab.getAttribute('data-subtab');
            const subsecciones = document.querySelectorAll('.subseccion');
            subsecciones.forEach(sec => sec.classList.remove('active'));
            const subseccionActiva = document.getElementById(`subseccion${subTabId.charAt(0).toUpperCase() + subTabId.slice(1)}`);
            if (subseccionActiva) subseccionActiva.classList.add('active');
        });
    });
}

function agregarEntrada() {
    productoCount++;
    const container = document.getElementById('listaEntradasContainer');
    if (!container) return;
    const nuevoItem = document.createElement('div');
    nuevoItem.className = 'entrada-item';
    nuevoItem.innerHTML = `<div class="entrada-header"><span class="entrada-numero">Producto #${productoCount}</span><i class="fas fa-trash-alt eliminar-entrada" style="cursor: pointer;"></i></div>
        <div class="entrada-fields">
            <div class="input-group"><label>Producto</label><input type="text" class="entrada-nombre" placeholder="Nombre del producto"></div>
            <div class="input-row">
                <div class="input-group"><label>Categoría</label><select class="entrada-categoria"><option value="INSUMO">INSUMO</option><option value="HEMOGRAMA">HEMOGRAMA</option><option value="IH">IH</option><option value="CAMPAÑA">CAMPAÑA</option><option value="OFICINA">OFICINA</option></select></div>
                <div class="input-group"><label>Subcategoría</label><select class="entrada-subcategoria"><option value="ASEPSIA">ASEPSIA</option><option value="TOMA DE MUESTRA">TOMA DE MUESTRA</option><option value="LAVADO DE MANOS">LAVADO DE MANOS</option><option value="PUNTERAS">PUNTERAS</option><option value="OTROS">OTROS</option><option value="INSUMOS VARIOS">INSUMOS VARIOS</option><option value="EPP">EPP</option><option value="BOLSAS BIOLÓGICAS">BOLSAS BIOLÓGICAS</option><option value="REACTIVOS">REACTIVOS</option><option value="SOL. DE LIMPIEZA">SOL. DE LIMPIEZA</option><option value="QC DE HG">QC DE HG</option><option value="CONTROLES">CONTROLES</option><option value="DILUYENTE">DILUYENTE</option><option value="ANTI-SUEROS">ANTI-SUEROS</option><option value="MERCH SOUVENIERS">MERCH SOUVENIERS</option><option value="REFRIGERIOS">REFRIGERIOS</option></select></div>
            </div>
            <div class="input-row"><div class="input-group"><label>Ubicación</label><input type="text" class="entrada-ubicacion" placeholder="Ubicación"></div><div class="input-group"><label>Unidad</label><input type="text" class="entrada-unidad" placeholder="UND / PAQUETE 100"></div></div>
            <div class="input-row"><div class="input-group"><label>Lote</label><input type="text" class="entrada-lote" placeholder="Código de lote"></div><div class="input-group"><label>Stock Mínimo</label><input type="number" class="entrada-stockMinimo" value="1"></div></div>
            <div class="input-row"><div class="input-group"><label>Cantidad (Stock)</label><input type="number" class="entrada-stock" required></div><div class="input-group"><label>Fecha Vencimiento</label><input type="date" class="entrada-fechaVenc"></div></div>
            <div class="input-group"><label>Observación</label><select class="entrada-observacion"><option value="VIGENTE">✅ VIGENTE</option><option value="POR VENCER">⚠️ POR VENCER</option><option value="VENCIDO">❌ VENCIDO</option><option value="S/F">📅 S/F</option></select></div>
        </div>`;
    container.appendChild(nuevoItem);
    const eliminarBtn = nuevoItem.querySelector('.eliminar-entrada');
    eliminarBtn.addEventListener('click', function() { if (document.querySelectorAll('.entrada-item').length > 1) nuevoItem.remove(); else alert("Debe haber al menos un producto"); });
}

async function guardarEntradasMasivas() {
    const entradas = document.querySelectorAll('#listaEntradasContainer .entrada-item');
    const productosAGuardar = [];
    let errores = [];
    entradas.forEach((entrada, index) => {
        const nombre = entrada.querySelector('.entrada-nombre')?.value.trim();
        if (!nombre) { errores.push(`Producto #${index + 1}: El nombre es obligatorio`); return; }
        const stock = parseInt(entrada.querySelector('.entrada-stock')?.value) || 0;
        if (stock <= 0) { errores.push(`Producto #${index + 1}: La cantidad debe ser mayor a 0`); return; }
        productosAGuardar.push({
            nombre: nombre,
            categoria: entrada.querySelector('.entrada-categoria')?.value || "INSUMO",
            subcategoria: entrada.querySelector('.entrada-subcategoria')?.value || obtenerSubcategoriaPorNombre(nombre),
            ubicacion: entrada.querySelector('.entrada-ubicacion')?.value || "",
            unidad: entrada.querySelector('.entrada-unidad')?.value || "UND",
            lote: entrada.querySelector('.entrada-lote')?.value || "S/L",
            stockMinimo: parseInt(entrada.querySelector('.entrada-stockMinimo')?.value) || 1,
            stock: stock,
            fechaVenc: entrada.querySelector('.entrada-fechaVenc')?.value || "",
            observacion: entrada.querySelector('.entrada-observacion')?.value || "VIGENTE"
        });
    });
    if (errores.length > 0) { alert("❌ Errores:\n" + errores.join("\n")); return; }
    if (productosAGuardar.length === 0) { alert("⚠️ No hay productos para guardar"); return; }
    try {
        for (const p of productosAGuardar) { await addDoc(productosRef, p); }
        alert(`✅ ${productosAGuardar.length} producto(s) guardado(s) correctamente`);
        await cargarProductos();
        const container = document.getElementById('listaEntradasContainer');
        if (container) {
            productoCount = 1;
            container.innerHTML = `<div class="entrada-item"><div class="entrada-header"><span class="entrada-numero">Producto #1</span><i class="fas fa-trash-alt eliminar-entrada" style="display: none;"></i></div>
                <div class="entrada-fields">
                    <div class="input-group"><label>Producto</label><input type="text" class="entrada-nombre" placeholder="Nombre del producto"></div>
                    <div class="input-row"><div class="input-group"><label>Categoría</label><select class="entrada-categoria"><option value="INSUMO">INSUMO</option><option value="HEMOGRAMA">HEMOGRAMA</option><option value="IH">IH</option><option value="CAMPAÑA">CAMPAÑA</option><option value="OFICINA">OFICINA</option></select></div><div class="input-group"><label>Subcategoría</label><select class="entrada-subcategoria"><option value="ASEPSIA">ASEPSIA</option><option value="TOMA DE MUESTRA">TOMA DE MUESTRA</option><option value="LAVADO DE MANOS">LAVADO DE MANOS</option><option value="PUNTERAS">PUNTERAS</option><option value="OTROS">OTROS</option><option value="INSUMOS VARIOS">INSUMOS VARIOS</option><option value="EPP">EPP</option><option value="BOLSAS BIOLÓGICAS">BOLSAS BIOLÓGICAS</option><option value="REACTIVOS">REACTIVOS</option><option value="SOL. DE LIMPIEZA">SOL. DE LIMPIEZA</option><option value="QC DE HG">QC DE HG</option><option value="CONTROLES">CONTROLES</option><option value="DILUYENTE">DILUYENTE</option><option value="ANTI-SUEROS">ANTI-SUEROS</option><option value="MERCH SOUVENIERS">MERCH SOUVENIERS</option><option value="REFRIGERIOS">REFRIGERIOS</option></select></div></div>
                    <div class="input-row"><div class="input-group"><label>Ubicación</label><input type="text" class="entrada-ubicacion" placeholder="Ubicación"></div><div class="input-group"><label>Unidad</label><input type="text" class="entrada-unidad" placeholder="UND / PAQUETE 100"></div></div>
                    <div class="input-row"><div class="input-group"><label>Lote</label><input type="text" class="entrada-lote" placeholder="Código de lote"></div><div class="input-group"><label>Stock Mínimo</label><input type="number" class="entrada-stockMinimo" value="1"></div></div>
                    <div class="input-row"><div class="input-group"><label>Cantidad (Stock)</label><input type="number" class="entrada-stock" required></div><div class="input-group"><label>Fecha Vencimiento</label><input type="date" class="entrada-fechaVenc"></div></div>
                    <div class="input-group"><label>Observación</label><select class="entrada-observacion"><option value="VIGENTE">✅ VIGENTE</option><option value="POR VENCER">⚠️ POR VENCER</option><option value="VENCIDO">❌ VENCIDO</option><option value="S/F">📅 S/F</option></select></div>
                </div></div>`;
        }
    } catch (error) { console.error("Error guardando:", error); alert("❌ Error al guardar los productos"); }
}

function setupEntradas() {
    const btnAgregar = document.getElementById('btnAgregarEntrada');
    const btnGuardar = document.getElementById('btnGuardarEntradas');
    if (btnAgregar) btnAgregar.addEventListener('click', agregarEntrada);
    if (btnGuardar) btnGuardar.addEventListener('click', guardarEntradasMasivas);
}

function cargarProductosEnSeccionPedido() {
    if (!listaProductosSeccion) return;

    // 1. Agrupar productos por nombre
    const productosMap = new Map();
    productos.forEach(p => {
        const nombre = p.nombre;
        if (!productosMap.has(nombre)) {
            productosMap.set(nombre, []);
        }
        productosMap.get(nombre).push(p);
    });

    // 2. Ordenar los lotes de cada producto por fecha de vencimiento (más cercano primero)
    for (let [nombre, lotes] of productosMap.entries()) {
        lotes.sort((a, b) => {
            // Si no tiene fecha, va al final
            const fechaA = a.fechaVenc ? new Date(a.fechaVenc) : new Date('2100-01-01');
            const fechaB = b.fechaVenc ? new Date(b.fechaVenc) : new Date('2100-01-01');
            return fechaA - fechaB;
        });
    }

    // 3. Filtrar por búsqueda (si existe)
    let productosFiltrados = [];
    const busqueda = modalSearchInput2 ? modalSearchInput2.value.toLowerCase() : '';
    
    for (let [nombre, lotes] of productosMap.entries()) {
        if (!busqueda || nombre.toLowerCase().includes(busqueda)) {
            productosFiltrados.push({ nombre, lotes });
        }
    }

    // 4. Generar HTML
    let html = '';
    productosFiltrados.forEach(item => {
        const lotes = item.lotes;
        
        // Si solo hay un lote, mostrarlo directamente
        if (lotes.length === 1) {
            const p = lotes[0];
            const subcategoria = p.subcategoria || obtenerSubcategoriaPorNombre(p.nombre);
            const fechaVencMostrar = p.fechaVenc ? new Date(p.fechaVenc).toLocaleDateString() : 'S/F';
            html += `<div class="producto-item">
                <input type="checkbox" class="producto-checkbox" data-id="${p.id}" data-nombre="${escapeHtml(p.nombre)}" data-unidad="${escapeHtml(p.unidad || 'UND')}" data-stock="${p.stock}" data-lote="${escapeHtml(p.lote || 'S/L')}" data-fecha="${p.fechaVenc || ''}">
                <div class="producto-info">
                    <div class="producto-nombre">${escapeHtml(p.nombre)}</div>
                    <div class="producto-stock">📦 Lote: ${escapeHtml(p.lote || 'S/L')} | ⏳ Vence: ${fechaVencMostrar} | 📊 Stock: ${p.stock} ${p.unidad || 'UND'} | 🏷️ Sub: ${escapeHtml(subcategoria)}</div>
                </div>
                <input type="number" class="producto-cantidad" placeholder="Cantidad" min="1" max="${p.stock}" disabled>
            </div>`;
        } 
        // Si hay múltiples lotes, crear un selector
        else {
            html += `<div class="producto-item-multiple">
                <div class="producto-info-multiple">
                    <div class="producto-nombre">${escapeHtml(item.nombre)}</div>
                    <div class="producto-stock-multiple">
                        <select class="producto-lote-select" data-nombre="${escapeHtml(item.nombre)}">
                            ${lotes.map(lote => {
                                const fechaVencMostrar = lote.fechaVenc ? new Date(lote.fechaVenc).toLocaleDateString() : 'S/F';
                                return `<option value="${lote.id}" data-unidad="${escapeHtml(lote.unidad || 'UND')}" data-stock="${lote.stock}" data-lote="${escapeHtml(lote.lote || 'S/L')}" data-fecha="${lote.fechaVenc || ''}">
                                    📦 Lote: ${escapeHtml(lote.lote || 'S/L')} | ⏳ Vence: ${fechaVencMostrar} | 📊 Stock: ${lote.stock} ${lote.unidad || 'UND'}
                                </option>`;
                            }).join('')}
                        </select>
                        <input type="number" class="producto-cantidad-multiple" placeholder="Cantidad" min="1" disabled>
                        <button class="btn-agregar-lote"><i class="fas fa-plus-circle"></i> Agregar</button>
                    </div>
                </div>
                <div class="lotes-agregados" data-nombre="${escapeHtml(item.nombre)}"></div>
            </div>`;
        }
    });
    
    listaProductosSeccion.innerHTML = html;

    // 5. Manejar eventos para productos únicos (checkbox + cantidad)
    document.querySelectorAll('#listaProductosSeccion .producto-checkbox').forEach(cb => {
        cb.addEventListener('change', (e) => {
            const cantidadInput = cb.closest('.producto-item').querySelector('.producto-cantidad');
            cantidadInput.disabled = !cb.checked;
            if (!cb.checked) cantidadInput.value = "";
        });
    });

    // 6. Manejar eventos para productos con múltiples lotes (selector + cantidad + botón agregar)
    document.querySelectorAll('#listaProductosSeccion .btn-agregar-lote').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const container = btn.closest('.producto-item-multiple');
            const select = container.querySelector('.producto-lote-select');
            const cantidadInput = container.querySelector('.producto-cantidad-multiple');
            const cantidad = parseInt(cantidadInput.value);
            const selectedOption = select.options[select.selectedIndex];
            const loteId = selectedOption.value;
            const loteNombre = selectedOption.text;
            const unidad = selectedOption.dataset.unidad;
            const stock = parseInt(selectedOption.dataset.stock);
            const nombreProducto = select.dataset.nombre;

            if (!cantidad || cantidad <= 0) {
                alert(`⚠️ Ingrese una cantidad válida para: ${nombreProducto}`);
                return;
            }
            if (cantidad > stock) {
                alert(`⚠️ No hay suficiente stock. Disponible: ${stock} ${unidad}`);
                return;
            }

            // Crear el checkbox virtual para este lote
            const lotesAgregadosDiv = container.querySelector('.lotes-agregados');
            const itemId = `temp_${Date.now()}_${Math.random()}`;
            const nuevoItem = document.createElement('div');
            nuevoItem.className = 'lote-agregado-item';
            nuevoItem.innerHTML = `
                <input type="checkbox" class="lote-agregado-checkbox" data-id="${loteId}" data-nombre="${escapeHtml(nombreProducto)}" data-cantidad="${cantidad}" data-unidad="${escapeHtml(unidad)}" data-stock-original="${stock}" checked style="display: none;">
                <span>✅ ${escapeHtml(nombreProducto)} - ${loteNombre} - Cantidad: ${cantidad} ${unidad}</span>
                <i class="fas fa-trash-alt eliminar-lote-agregado" style="cursor: pointer; margin-left: 10px;"></i>
            `;
            lotesAgregadosDiv.appendChild(nuevoItem);
            
            // Limpiar cantidad
            cantidadInput.value = "";
            
            // Agregar evento para eliminar este lote específico
            nuevoItem.querySelector('.eliminar-lote-agregado').addEventListener('click', () => {
                nuevoItem.remove();
            });
        });
    });
}

async function generarPedidoSeccion() {
    const quienEntrega = quienEntrega2 ? quienEntrega2.value : '';
    const quienSolicita = quienSolicita2 ? quienSolicita2.value : '';
    const areaDestino = areaDestino2 ? areaDestino2.value : '';
    const fecha = fechaPedido2 ? fechaPedido2.value : '';
    
    if (!quienEntrega) { alert("⚠️ Seleccione quién ENTREGA el pedido"); return; }
    if (!quienSolicita) { alert("⚠️ Seleccione quién SOLICITA el pedido"); return; }
    if (!areaDestino) { alert("⚠️ Seleccione el Área Destino"); return; }
    
    const productosSeleccionados = [];
    
    // 1. Procesar productos de lote único (checkbox + cantidad)
    const checkboxes = document.querySelectorAll('#listaProductosSeccion .producto-checkbox:checked');
    for (const cb of checkboxes) {
        const item = cb.closest('.producto-item');
        const cantidadInput = item.querySelector('.producto-cantidad');
        const cantidad = parseInt(cantidadInput.value);
        const stock = parseInt(cb.dataset.stock);
        
        if (!cantidad || cantidad <= 0) { 
            alert(`⚠️ Ingrese una cantidad válida para: ${cb.dataset.nombre}`); 
            return; 
        }
        if (cantidad > stock) { 
            alert(`⚠️ No hay suficiente stock de: ${cb.dataset.nombre}. Stock disponible: ${stock}`); 
            return; 
        }
        productosSeleccionados.push({ 
            id: cb.dataset.id, 
            nombre: cb.dataset.nombre, 
            cantidad: cantidad, 
            unidad: cb.dataset.unidad,
            lote: cb.dataset.lote,
            fechaVenc: cb.dataset.fecha,
            stockDisponible: stock 
        });
    }
    
    // 2. Procesar productos de lote múltiple (los agregados con el botón)
    const lotesAgregados = document.querySelectorAll('#listaProductosSeccion .lote-agregado-checkbox:checked');
    for (const cb of lotesAgregados) {
        productosSeleccionados.push({ 
            id: cb.dataset.id, 
            nombre: cb.dataset.nombre, 
            cantidad: parseInt(cb.dataset.cantidad), 
            unidad: cb.dataset.unidad,
            lote: cb.dataset.lote,
            fechaVenc: cb.dataset.fecha,
            stockDisponible: cb.dataset.stockOriginal
        });
    }
    
    if (productosSeleccionados.length === 0) { 
        alert("⚠️ Seleccione al menos un producto"); 
        return; 
    }
    
    const pedido = { 
        quienEntrega, 
        quienSolicita, 
        areaDestino, 
        fecha, 
        productos: productosSeleccionados, 
        fechaCreacion: new Date().toISOString() 
    };
    
    try {
        // Aquí puedes añadir lógica para descontar el stock si es necesario
        // for (const prod of productosSeleccionados) { ... }
        
        await addDoc(pedidosRef, pedido);
        generarPDF(pedido, 'solicitud');
        alert("✅ Pedido generado correctamente y PDF descargado");
        
        // Limpiar selección después de generar el pedido
        document.querySelectorAll('#listaProductosSeccion .producto-checkbox:checked').forEach(cb => {
            cb.checked = false;
            const cantidadInput = cb.closest('.producto-item').querySelector('.producto-cantidad');
            cantidadInput.disabled = true;
            cantidadInput.value = "";
        });
        
        // Limpiar lotes múltiples
        document.querySelectorAll('#listaProductosSeccion .lotes-agregados').forEach(container => {
            container.innerHTML = '';
        });
        
        if (document.querySelector('.tab-btn.active')?.getAttribute('data-categoria') === "historial") {
            await cargarPedidos();
        }
    } catch (error) { 
        console.error("Error guardando pedido:", error); 
        alert("❌ Error al guardar el pedido"); 
    }
}

async function cargarDatosFijos() {
    try {
        const entregasSnap = await getDocs(entregasRef);
        const solicitudesSnap = await getDocs(solicitudesRef);
        const areasSnap = await getDocs(areasRef);
        const entregasLista = entregasSnap.docs.map(doc => doc.data().nombre);
        const solicitudesLista = solicitudesSnap.docs.map(doc => doc.data().nombre);
        const areasLista = areasSnap.docs.map(doc => doc.data().nombre);
        if (quienEntrega2) {
            quienEntrega2.innerHTML = '<option value="">-- Seleccionar --</option>';
            entregasLista.forEach(nombre => { quienEntrega2.innerHTML += `<option value="${escapeHtml(nombre)}">${escapeHtml(nombre)}</option>`; });
        }
        if (quienSolicita2) {
            quienSolicita2.innerHTML = '<option value="">-- Seleccionar --</option>';
            solicitudesLista.forEach(nombre => { quienSolicita2.innerHTML += `<option value="${escapeHtml(nombre)}">${escapeHtml(nombre)}</option>`; });
        }
        if (areaDestino2) {
            areaDestino2.innerHTML = '<option value="">-- Seleccionar --</option>';
            areasLista.forEach(area => { areaDestino2.innerHTML += `<option value="${escapeHtml(area)}">${escapeHtml(area)}</option>`; });
        }
    } catch (error) { console.error("Error cargando datos fijos:", error); }
}

// EVENTOS
if (form) form.addEventListener('submit', guardarProducto);
if (cancelBtn) cancelBtn.addEventListener('click', cancelarEdicion);
if (searchInput) searchInput.addEventListener('input', renderizarTabla);
if (modalSearchInput2) modalSearchInput2.addEventListener('input', cargarProductosEnSeccionPedido);
if (btnGenerarPedidoSeccion) btnGenerarPedidoSeccion.addEventListener('click', generarPedidoSeccion);

window.eliminarProducto = eliminarProducto;
window.editarProducto = editarProducto;

// INICIALIZAR
setupTabs();
setupMenu();
setupSubTabs();
setupEntradas();
cargarProductos();
cargarDatosFijos();