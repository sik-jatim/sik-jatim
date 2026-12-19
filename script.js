
    async function muatDataBencana() {
        try {
            const response = await fetch("data_kebencanaan.csv");

            if (!response.ok) {
                throw new Error("File CSV tidak ditemukan.");
            }

            const csv = await response.text();

            // MEMISAHKAN BARIS CSV
            const rows = csv
                .split(/\r?\n/)
                .map(baris => baris.split(","));

            // MENCARI HEADER DATA
            const headerIndex = rows.findIndex(row =>
                row.some(kolom =>
                    kolom.trim() === "Kode Wilayah Kabupaten / Kota"
                )
            );

            if (headerIndex === -1) {
                throw new Error("Judul kolom data tidak ditemukan.");
            }

            const headers = rows[headerIndex];

            // MENGAMBIL 9 JENIS BENCANA
            const jenis = headers.slice(5, 14).map((nama, i) => ({
                nama: nama.trim(),
                index: i + 5
            }));

            // MENGAMBIL DATA WILAYAH
            const data = rows.slice(headerIndex + 1)
                .filter(row =>
                    row[1]?.trim() &&
                    row[2]?.trim() &&
                    /^\d+$/.test(row[1].trim())
                );

            // MENGUBAH TANDA MINUS MENJADI 0
            function angka(nilai) {
                const bersih = String(nilai || "").trim();
                if (bersih === "-" || bersih === "") return 0;
                return Number(bersih);
            }

            // MENGHITUNG TOTAL SETIAP WILAYAH
            const hasil = data.map(row => {
                const rincian = jenis.map(item => ({
                    nama: item.nama,
                    jumlah: angka(row[item.index])
                }));

                const total = rincian.reduce(
                    (jumlah, item) => jumlah + item.jumlah, 0
                );

    return {
        kode: row[1].trim(),
        nama: row[2].trim(),

        // KOORDINAT LOKASI
        latitude: Number(row[3]),
        longitude: Number(row[4]),

        total,
        rincian
    };
            });

// STATUS FILTER JENIS BENCANA
let jenisTerpilih = "semua";
window.jenisTerpilihPeta = "semua";

// STATUS PENCARIAN WILAYAH
let kataKunciWilayah = "";
// MENGAMBIL DATA SESUAI FILTER JENIS BENCANA
function dataBerdasarkanFilter() {
    return hasil.map(wilayah => {
        const totalTerpilih = jenisTerpilih === "semua"
            ? wilayah.total
            : (
                wilayah.rincian.find(
                    item => item.nama.trim().toUpperCase() === jenisTerpilih.trim().toUpperCase()
                )?.jumlah || 0
            );

        return {
            ...wilayah,
            total: totalTerpilih
        };
    });
}

// FUNGSI TAMPILAN PERINGKAT WILAYAH
function renderPeringkatWilayah(dataPeringkat) {

    const daftar = document.getElementById("daftarPeringkat");

    if (!daftar) return;

    const peringkat = [...dataPeringkat]
        .filter(item => item.total > 0)
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

    if (peringkat.length === 0) {
        daftar.innerHTML = `
            <p class="ranking-empty">
                Belum ada data kejadian bencana.
            </p>
        `;
        return;
    }

    const totalMaksimal = peringkat[0].total;

    const podium = peringkat.slice(0, 3);
    const lainnya = peringkat.slice(3);

    daftar.innerHTML = `
        <div class="ranking-podium">

            ${podium.map((item, i) => `
                <div class="podium-card podium-rank-${i + 1}">

                    <div class="podium-medal">
                        ${["🥇", "🥈", "🥉"][i]}
                    </div>

                    <span class="podium-label">
                        PERINGKAT ${i + 1}
                    </span>

                    <h3>${item.nama}</h3>

                    <strong class="podium-total">
                        ${item.total.toLocaleString("id-ID")}
                    </strong>

                    <span class="podium-unit">
                        kejadian
                    </span>

                </div>
            `).join("")}

        </div>

        ${lainnya.length > 0 ? `
            <div class="ranking-lainnya">

                <h3>Wilayah Berikutnya</h3>

                ${lainnya.map((item, i) => `
                    <div class="ranking-item">

                        <div class="ranking-nomor">
                            ${i + 4}
                        </div>

                        <div class="ranking-detail">
                            <strong>${item.nama}</strong>

                            <div class="ranking-progress">
                                <div
                                    class="ranking-progress-bar"
                                    style="width: ${(item.total / totalMaksimal) * 100}%">
                                </div>
                            </div>
                        </div>

                        <strong class="ranking-jumlah">
                            ${item.total.toLocaleString("id-ID")}
                        </strong>

                    </div>
                `).join("")}

            </div>
        ` : ""}
    `;
}

// STATISTIK UTAMA BERDASARKAN FILTER
const dataAktif = dataBerdasarkanFilter();

const totalBencana = dataAktif.reduce(
    (jumlah, wilayah) => jumlah + wilayah.total, 0
);

document.getElementById("totalBencana").textContent =
    totalBencana.toLocaleString("id-ID");

document.getElementById("jenisBencana").textContent =
    jenisTerpilih === "semua" ? jenis.length : 1;

const elemenWilayah = document.getElementById("totalWilayah");

if (elemenWilayah) {
    elemenWilayah.textContent = dataAktif.filter(
        wilayah => wilayah.total > 0
    ).length;
}


// TABEL DATA WILAYAH + PAGINATION
const tabel = document.getElementById("tabelWilayah");

if (tabel) {
let hasilTampil = dataBerdasarkanFilter();
    let halamanAktif = 1;
    let jumlahPerHalaman = 10;

    function tampilkanTabelWilayah() {

        const totalHalaman = Math.ceil(
         hasilTampil.length/ jumlahPerHalaman
        );

        if (halamanAktif > totalHalaman) {
            halamanAktif = Math.max(1, totalHalaman);
        }

        const mulai = (halamanAktif - 1) * jumlahPerHalaman;
        const dataHalaman = hasilTampil.slice(
            mulai,
            mulai + jumlahPerHalaman
        );

        tabel.innerHTML = `
            <thead>
                <tr>
                    <th>No</th>
                    <th>Kabupaten/Kota</th>
                    <th>Jumlah Bencana</th>
                </tr>
            </thead>

            <tbody>
                ${dataHalaman.map((item, i) => `
                    <tr>
                        <td>${mulai + i + 1}</td>
                        <td>${item.nama}</td>
                        <td>${item.total}</td>
                    </tr>
                `).join("")}
            </tbody>
        `;

        const idPagination = "paginationWilayah";

        let pagination = document.getElementById(idPagination);

        if (!pagination) {
            pagination = document.createElement("div");
            pagination.id = idPagination;
            tabel.insertAdjacentElement("afterend", pagination);
        }

        pagination.innerHTML = `
            <div class="pagination-info">
              Menampilkan ${hasilTampil.length === 0 ? 0 : mulai + 1}
- ${Math.min(mulai + jumlahPerHalaman, hasilTampil.length)}
dari ${hasilTampil.length} wilayah
            </div>

            <div class="pagination-controls">

                <button
                    onclick="ubahHalamanWilayah(${halamanAktif - 1})"
                    ${halamanAktif === 1 ? "disabled" : ""}>
                    ❮ Sebelumnya
                </button>

                ${Array.from(
                    { length: totalHalaman },
                    (_, i) => `
                        <button
                            class="${halamanAktif === i + 1 ? "aktif" : ""}"
                            onclick="ubahHalamanWilayah(${i + 1})">
                            ${i + 1}
                        </button>
                    `
                ).join("")}

                <button
                    onclick="ubahHalamanWilayah(${halamanAktif + 1})"
                    ${halamanAktif === totalHalaman ? "disabled" : ""}>
                    Berikutnya ❯
                </button>

            </div>

            <div class="pagination-jumlah">
                <label>Data per halaman:</label>

                <select onchange="ubahJumlahWilayah(this.value)">
                    <option value="5" ${jumlahPerHalaman === 5 ? "selected" : ""}>5</option>
                    <option value="10" ${jumlahPerHalaman === 10 ? "selected" : ""}>10</option>
                    <option value="15" ${jumlahPerHalaman === 15 ? "selected" : ""}>15</option>
                    <option value="20" ${jumlahPerHalaman === 20 ? "selected" : ""}>20</option>
                </select>
            </div>
        `;
    }

    window.ubahHalamanWilayah = function(halaman) {
        const totalHalaman = Math.ceil(
            hasilTampil.length / jumlahPerHalaman
        );

        if (halaman < 1 || halaman > totalHalaman) return;

        halamanAktif = halaman;
        tampilkanTabelWilayah();
    };

    window.ubahJumlahWilayah = function(jumlah) {
        jumlahPerHalaman = Number(jumlah);
        halamanAktif = 1;
        tampilkanTabelWilayah();
    };
// FITUR PENCARIAN DATA WILAYAH
const inputCari = document.getElementById("cariWilayah");

if (inputCari) {
    inputCari.addEventListener("input", function() {

kataKunciWilayah = this.value.toLowerCase().trim();

hasilTampil = dataBerdasarkanFilter().filter(item =>
    item.nama.toLowerCase().includes(kataKunciWilayah)
);

        halamanAktif = 1;
        tampilkanTabelWilayah();
    });
}
// FILTER UTAMA UNTUK MEMPERBARUI SELURUH DASHBOARD
const filterBencana = document.getElementById("filterBencana");

if (filterBencana) {
    filterBencana.addEventListener("change", function () {

        jenisTerpilih = this.value;
jenisTerpilih = this.value;
window.jenisTerpilihPeta = jenisTerpilih;
        const dataFilter = dataBerdasarkanFilter();

        // PERBARUI TABEL
        hasilTampil = dataFilter.filter(item =>
            item.nama.toLowerCase().includes(kataKunciWilayah)
        );

        halamanAktif = 1;
        tampilkanTabelWilayah();

        // PERBARUI STATISTIK
        const totalFilter = dataFilter.reduce(
            (jumlah, wilayah) => jumlah + wilayah.total, 0
        );

        document.getElementById("totalBencana").textContent =
            totalFilter.toLocaleString("id-ID");

        document.getElementById("jenisBencana").textContent =
            jenisTerpilih === "semua" ? jenis.length : 1;

        const elemenWilayahFilter =
            document.getElementById("totalWilayah");

        if (elemenWilayahFilter) {
            elemenWilayahFilter.textContent =
                dataFilter.filter(item => item.total > 0).length;
        }

        // PERBARUI GRAFIK 1: JENIS BENCANA
        const totalJenisGrafikFilter = jenis.map(item => {
            const jumlah = dataFilter.reduce((total, wilayah) => {
                const rincian = wilayah.rincian.find(
                    r => r.nama.trim().toUpperCase() ===
                         item.nama.trim().toUpperCase()
                );

                return total + (rincian ? rincian.jumlah : 0);
            }, 0);

            return {
                nama: item.nama,
                jumlah: jumlah
            };
        }).sort((a, b) => b.jumlah - a.jumlah);
        

      const elemenChartJenis = document.getElementById("chartJenis");
        if (elemenChartJenis) {
            const maksimumJenisGrafik = Math.max(
                ...totalJenisGrafikFilter.map(item => item.jumlah),
                1
            );

            elemenChartJenis.innerHTML =
                totalJenisGrafikFilter.map(item => `
                    <div class="chart-item">
                        <div class="chart-label">
                            <span>${item.nama}</span>
                            <span class="chart-number">
                                ${item.jumlah.toLocaleString("id-ID")}
                            </span>
                        </div>
                        <div class="chart-track">
                            <div class="chart-fill"
                                style="width:${item.jumlah / maksimumJenisGrafik * 100}%">
                            </div>
                        </div>
                    </div>
                `).join("");
        }

        // PERBARUI PERINGKAT WILAYAH BERDASARKAN FILTER
renderPeringkatWilayah(dataFilter);
 

        // PERBARUI GRAFIK 10 WILAYAH
        const sepuluhFilter = [...dataFilter]
            .filter(item => item.total > 0)
            .sort((a, b) => b.total - a.total)
            .slice(0, 10);

       const chartWilayahFilter = document.getElementById("chartWilayah");

        if (chartWilayahFilter) {
            const maksimumWilayah = Math.max(
                ...sepuluhFilter.map(item => item.total),
                1
            );

            chartWilayahFilter.innerHTML = sepuluhFilter.map(item => `
                <div class="chart-item">
                    <div class="chart-label">
                        <span>${item.nama}</span>
                        <span class="chart-number">${item.total}</span>
                    </div>
                    <div class="chart-track">
                        <div class="chart-fill"
                            style="width:${item.total / maksimumWilayah * 100}%">
                        </div>
                    </div>
                </div>
            `).join("");
        }

        // PERBARUI PETA
    // tampilkanPeta(dataFilter);

    });
}
    // JALANKAN FILTER SAAT DASHBOARD PERTAMA KALI DIBUKA
    if (filterBencana) {
        filterBencana.dispatchEvent(new Event("change"));
    }
    tampilkanTabelWilayah();
}


// TAMPILKAN PERINGKAT WILAYAH SAAT HALAMAN DIBUKA
renderPeringkatWilayah(dataBerdasarkanFilter());

 


// MENGHITUNG TOTAL SETIAP JENIS BENCANA
const totalJenis = jenis.map(item => {
    const jumlah = hasil.reduce((total, wilayah) => {
        const rincian = wilayah.rincian.find(
            bencana => bencana.nama.trim().toUpperCase() ===
                       item.nama.trim().toUpperCase()
        );

        return total + (rincian ? rincian.jumlah : 0);
    }, 0);

    return {
        nama: item.nama,
        jumlah: jumlah
    };
});

// GRAFIK 3: PERBANDINGAN JENIS BENCANA DOMINAN
const dataDominan = [...totalJenis]
    .sort((a, b) => b.jumlah - a.jumlah)
    .slice(0, 5);

const chartTren = document.getElementById("grafikTrenBencana");

if (chartTren) {
    new Chart(chartTren, {
        type: "bar",
        data: {
            labels: dataDominan.map(item => item.nama),
            datasets: [{
    label: "Jumlah Kejadian",
    data: dataDominan.map(item => item.jumlah),

   backgroundColor: [
    "#2563EB",
    "#FF7900",
    "#A020F0",
    "#38B6FF",
    "#C77DFF"
],

borderColor: [
    "#1D4ED8",
    "#E65C00",
    "#7200C9",
    "#0066CC",
    "#A020F0"
],

    borderWidth: 1,
    borderRadius: 8,
    borderSkipped: false
}]
        },
        options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
    x: {
        beginAtZero: true,
        title: {
            display: true,
            text: "Jumlah Jenis Bencana",
            color: "#0B1F3A",
            font: {
                size: 13,
                weight: "bold"
            }
        },
       ticks: {
    stepSize: 1,
   color: "#FFFFFF"
},
        grid: {
           color: "rgba(11, 31, 58, 0.08)"
        }
    },
    y: {
        beginAtZero: true,
        title: {
            display: true,
            text: "Total Kejadian Bencana",
           color: "#0B1F3A",
            font: {
                size: 13,
                weight: "bold"
            }
        },
 ticks: {
    color: "#FFFFFF"
},
        grid: {
           color: "rgba(11, 31, 58, 0.08)"
        }
    }
}
        }
    });
}

// GRAFIK 4: KOMPOSISI JENIS BENCANA PER WILAYAH
const wilayahKomposisi = [...dataBerdasarkanFilter()]
    .filter(item => item.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

const chartKomposisi = document.getElementById("grafikKomposisiWilayah");

if (chartKomposisi) {
    new Chart(chartKomposisi, {
        type: "bar",
        data: {
            labels: wilayahKomposisi.map(item => item.nama),
            datasets: jenis.map((item, index) => {
              
const warna = [
    "#2563EB", // Biru utama
    "#FF7900", // Orange vivid
    "#A020F0", // Ungu vivid
    "#38B6FF", // Biru terang
    "#FFAA33", // Orange terang
    "#C77DFF", // Ungu terang
    "#0066CC", // Biru tua
    "#E65C00", // Orange tua
    "#7200C9"  // Ungu tua
];

                return {
                    label: item.nama,
                    data: wilayahKomposisi.map(wilayah => {
                        const rincian = wilayah.rincian.find(
                            r => r.nama.trim().toUpperCase() ===
                                 item.nama.trim().toUpperCase()
                        );

                        return rincian ? rincian.jumlah : 0;
                    }),
                    backgroundColor: warna[index % warna.length]
                };
            })
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            },
            scales: {
                x: {
                    stacked: true
                },
                y: {
                    stacked: true,
                    beginAtZero: true
                }
            }
        }
    });
}


    // PETA ILUSTRASI PERSEBARAN BENCANA JAWA TIMUR
    
// ==========================================
// PETA GIS INTERAKTIF SIK-JATIM
// ==========================================


var petaGIS;
var layerWilayahGIS;
var dataBatasJatimGIS;
var dataWilayahAktifGIS;


// Menyamakan penulisan nama kabupaten/kota
function normalisasiNamaWilayahGIS(nama) {
    return String(nama || "")
        .toUpperCase()
        .replace(/\bKABUPATEN\b/g, "")
        .replace(/\bKAB\.\b/g, "")
        .replace(/\bKOTA\b/g, "")
        .replace(/[^A-Z0-9]/g, "")
        .trim();
}

// Mencari data CSV berdasarkan nama wilayah
function cariDataWilayahGIS(nama) {
    const namaNormal = normalisasiNamaWilayahGIS(nama);

    return dataWilayahAktifGIS.find(item =>
        normalisasiNamaWilayahGIS(item.nama) === namaNormal
    );
}

// Menghitung jumlah kejadian sesuai pilihan filter
function hitungKejadianGIS(wilayah, jenis) {
    if (!wilayah) return null;

    if (jenis === "total") {
        return Number(wilayah.total) || 0;
    }

    const rincian = (wilayah.rincian || []).find(item =>
        item.nama.trim().toUpperCase() === jenis.trim().toUpperCase()
    );

    return rincian ? Number(rincian.jumlah) || 0 : 0;
}

// Menentukan warna berdasarkan jumlah kejadian
function warnaKategoriGIS(jumlah) {
    if (jumlah === null) return "#94A3B8";
    if (jumlah >= 20) return "#DC2626";
    if (jumlah >= 10) return "#FACC15";
    return "#168AAD";
}

// Mengamankan teks untuk ditampilkan
function amanTeksGIS(teks) {
    return String(teks ?? "").replace(/[&<>"']/g, karakter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[karakter]);
}

// Membuat informasi popup wilayah
function isiPopupGIS(nama, wilayah, jenis, jumlah) {
    if (!wilayah) {
        return `
            <div class="popup-gis">
                <h3>${amanTeksGIS(nama)}</h3>
                <p>Data kejadian tidak ditemukan dalam dataset SIK-JATIM.</p>
            </div>
        `;
    }

    const kategori = jumlah >= 20
        ? "Tinggi"
        : jumlah >= 10
        ? "Sedang"
        : "Rendah";

    const rincian = jenis === "total"
        ? (wilayah.rincian || []).map(item => `
            <li>
                ${amanTeksGIS(item.nama)}:
                <strong>${Number(item.jumlah) || 0}</strong>
            </li>
        `).join("")
        : "";

    return `
        <div class="popup-gis">
            <h3>${amanTeksGIS(nama)}</h3>
            <p>Jumlah kejadian:
                <strong>${jumlah}</strong>
            </p>
            <p>Kategori:
                <strong>${kategori}</strong>
            </p>
            ${
                jenis === "total"
                ? `<hr><strong>Rincian Jenis Bencana</strong><ul>${rincian}</ul>`
                : `<p>Jenis bencana: ${amanTeksGIS(jenis)}</p>`
            }
        </div>
    `;
}

// Memperbarui warna seluruh wilayah
function perbaruiTampilanGIS() {
    if (!layerWilayahGIS) return;

    const pilihan = document.getElementById("filterPetaBencana");
    const jenis = pilihan ? pilihan.value : "total";

    layerWilayahGIS.eachLayer(layer => {
        const properti = layer.feature.properties || {};
        const nama = properti.WADMKK || properti.NAMOBJ || "Wilayah";
        const wilayah = cariDataWilayahGIS(nama);
        const jumlah = hitungKejadianGIS(wilayah, jenis);

        layer.setStyle({
            fillColor: warnaKategoriGIS(jumlah),
            weight: 1.5,
            color: "#FFFFFF",
            opacity: 1,
            fillOpacity: jumlah === null ? 0.35 : 0.78
        });

        layer.setPopupContent(
            isiPopupGIS(nama, wilayah, jenis, jumlah)
        );
    });
}

// Fungsi utama peta GIS
async function tampilkanPeta(dataWilayah) {

    window.dataWilayahPeta = dataWilayah;
    dataWilayahAktifGIS = dataWilayah;

    const wadah = document.getElementById("petaBencana");

    if (!wadah) return;

    if (typeof L === "undefined") {
        wadah.innerHTML =
            "Leaflet belum berhasil dimuat. Periksa koneksi internet.";
        return;
    }

    wadah.innerHTML = "Memuat batas wilayah GIS Jawa Timur...";

    try {

        // Mengambil GeoJSON batas kabupaten/kota dari BIG
        if (!dataBatasJatimGIS) {

           

const parameter = new URLSearchParams({
    where: "wadmpr='Jawa Timur'",
    outFields: "*",
    returnGeometry: "true",
    outSR: "4326",
    f: "geojson"
});
const alamatBIG =
    "https://geoservices.big.go.id/rbi/rest/services/" +
    "BATASWILAYAH/BATAS_WILAYAH/MapServer/13/query";
const respons = await fetch(
    alamatBIG + "?" + parameter.toString()
);


            if (!respons.ok) {
                throw new Error("Layanan batas wilayah BIG tidak merespons.");
            }

            const geojson = await respons.json();

            if (!geojson.features || geojson.features.length === 0) {
                throw new Error("Data batas wilayah Jawa Timur kosong.");
            }

            dataBatasJatimGIS = geojson;
        }

        // Membuat peta Leaflet
        if (!petaGIS) {

            wadah.innerHTML = "";

            petaGIS = L.map(wadah).setView([-7.7, 112.5], 7);

            L.tileLayer(
                "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
                {
                    attribution:
                        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                }
            ).addTo(petaGIS);
        }

        // Menghapus layer lama
        if (layerWilayahGIS) {
            petaGIS.removeLayer(layerWilayahGIS);
        }

        // Menggambar poligon kabupaten/kota
        layerWilayahGIS = L.geoJSON(dataBatasJatimGIS, {

            style: function(feature) {

                const properti = feature.properties || {};
                const nama = properti.WADMKK || properti.NAMOBJ || "";
                const wilayah = cariDataWilayahGIS(nama);

                const pilihan = document.getElementById("filterPetaBencana");
                const jenis = pilihan ? pilihan.value : "total";

                const jumlah = hitungKejadianGIS(wilayah, jenis);

                return {
                    fillColor: warnaKategoriGIS(jumlah),
                    weight: 1.5,
                    color: "#FFFFFF",
                    opacity: 1,
                    fillOpacity: jumlah === null ? 0.35 : 0.78
                };
            },

            onEachFeature: function(feature, layer) {

                const properti = feature.properties || {};
                const nama = properti.WADMKK || properti.NAMOBJ || "Wilayah";

                layer.bindPopup("");

                layer.on("mouseover", function() {
                    layer.setStyle({
                        weight: 3,
                        color: "#102A43",
                        fillOpacity: 0.95
                    });

                    layer.bringToFront();
                });

                layer.on("mouseout", function() {
                    perbaruiTampilanGIS();
                });

                layer.on("click", function() {

                    const pilihan = document.getElementById("filterPetaBencana");
                    const jenis = pilihan ? pilihan.value : "total";

                    const wilayah = cariDataWilayahGIS(nama);
                    const jumlah = hitungKejadianGIS(wilayah, jenis);

                    layer.setPopupContent(
                        isiPopupGIS(nama, wilayah, jenis, jumlah)
                    );
                });
            }

        }).addTo(petaGIS);

        // Menyesuaikan tampilan seluruh Jawa Timur
        const batasPeta = layerWilayahGIS.getBounds();

        if (batasPeta.isValid()) {
            petaGIS.fitBounds(batasPeta, {
                padding: [15, 15]
            });
        }

        // Menghubungkan filter jenis bencana
        const filter = document.getElementById("filterPetaBencana");

        if (filter) {
            filter.onchange = function() {
                perbaruiTampilanGIS();
            };
        }

        perbaruiTampilanGIS();

        setTimeout(() => {
            petaGIS.invalidateSize();
        }, 300);

    } catch (error) {

        console.error("Gagal memuat peta GIS:", error);

        wadah.innerHTML = `
            <div style="padding:20px;text-align:center;">
                <strong>Peta GIS belum berhasil dimuat.</strong>
                <p>${amanTeksGIS(error.message)}</p>
                <p>Periksa koneksi internet dan coba muat ulang halaman.</p>
            </div>
        `;
    }
}

//tampilkanPeta(dataBerdasarkanFilter());

// VISUALISASI 1: HEATMAP INTENSITAS BENCANA

const heatmapBencana = document.getElementById("heatmapBencana");

if (heatmapBencana) {
    const jumlahMaksimum = Math.max(
        ...hasil.flatMap(wilayah =>
            wilayah.rincian.map(item => item.jumlah)
        ),
        1
    );

    function warnaHeatmap(nilai) {
        if (nilai === 0) return "#E1EAF0";

        const intensitas = nilai / jumlahMaksimum;

        if (intensitas <= 0.25) return "#B8E3DD";
        if (intensitas <= 0.50) return "#36B3B2";
        if (intensitas <= 0.75) return "#167D8D";

        return "#FF4500";
    }

    const header = jenis.map(item =>
        `<th>${item.nama}</th>`
    ).join("");

    const baris = hasil.map(wilayah => {
        const sel = jenis.map(item => {
            const rincian = wilayah.rincian.find(
                r => r.nama.trim().toUpperCase() ===
                     item.nama.trim().toUpperCase()
            );

            const jumlah = rincian ? rincian.jumlah : 0;
            const warna = warnaHeatmap(jumlah);
            const warnaTeks = jumlah > 0 &&
                jumlah / jumlahMaksimum > 0.25
                ? "#FFFFFF"
                : "#101E2B";

            return `
                <td
                    style="background:${warna};color:${warnaTeks}"
                    title="${wilayah.nama} - ${item.nama}: ${jumlah}"
                >
                    ${jumlah.toLocaleString("id-ID")}
                </td>
            `;
        }).join("");

        return `
            <tr>
                <td>${wilayah.nama}</td>
                ${sel}
            </tr>
        `;
    }).join("");

    heatmapBencana.innerHTML = `
        <table class="heatmap-table">
            <thead>
                <tr>
                    <th>Wilayah</th>
                    ${header}
                </tr>
            </thead>
            <tbody>
                ${baris}
            </tbody>
        </table>

        <div class="heatmap-legend">
            <span>Keterangan intensitas:</span>

            <span class="heatmap-legend-item">
                <span class="heatmap-color" style="background:#E1EAF0"></span>
                0 kejadian
            </span>

            <span class="heatmap-legend-item">
                <span class="heatmap-color" style="background:#B8E3DD"></span>
                Rendah
            </span>

            <span class="heatmap-legend-item">
                <span class="heatmap-color" style="background:#36B3B2"></span>
                Sedang
            </span>

            <span class="heatmap-legend-item">
                <span class="heatmap-color" style="background:#167D8D"></span>
                Tinggi
            </span>

            <span class="heatmap-legend-item">
                <span class="heatmap-color" style="background:#FF4500"></span>
                Sangat tinggi
            </span>
        </div>
    `;
}

// VISUALISASI 2: BUBBLE CHART

const bubbleCanvas = document.getElementById("bubbleBencana");

const warnaAngkaBubble = document.body.classList.contains("mode-gelap")
    ? "#FFEA00"
    : "#101E2B";

if (bubbleCanvas) {
    const dataBubble = hasil
        .filter(wilayah => wilayah.total > 0)
        .map(wilayah => {
            const jumlahJenis = wilayah.rincian.filter(
                item => item.jumlah > 0
            ).length;

            return {
                x: jumlahJenis,
                y: wilayah.total,
                r: Math.max(
                    5,
                    Math.min(22, Math.sqrt(wilayah.total) * 1.5)
                ),
                nama: wilayah.nama
            };
        });

    window.chartBubbleBencana = new Chart(bubbleCanvas, {
        type: "bubble",

        data: {
            datasets: [{
                label: "Kabupaten/Kota",
                data: dataBubble,
                backgroundColor: "rgba(54, 179, 178, 0.65)",
                borderColor: "#167D8D",
                borderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const item = context.raw;

                            return [
                                "Wilayah: " + item.nama,
                                "Jumlah jenis bencana: " + item.x,
                                "Total kejadian: " +
                                    item.y.toLocaleString("id-ID")
                            ];
                        }
                    }
                }
            },

            scales: {
    x: {
        display: true,
                    type: "linear",
                    position: "bottom",
                    beginAtZero: true,

                    title: {
                        display: true,
                        text: "SUMBU X — JUMLAH JENIS BENCANA (JENIS)",
                        color: document.body.classList.contains("mode-gelap")
                            ? "#5EEAD4"
                            : "#167D8D",
                        font: {
                            size: 14,
                            weight: "bold"
                        },
                        padding: 12
                    },

                    ticks: {
                        stepSize: 1,
                        color: warnaAngkaBubble,
                        font: {
                            size: 12,
                            weight: "bold"
                        }
                    },

                    grid: {
                        color: document.body.classList.contains("mode-gelap")
                            ? "rgba(255,255,255,0.22)"
                            : "rgba(35,70,90,0.22)",
                        lineWidth: 1.2
                    },

                    border: {
                        color: "#36B3B2",
                        width: 1.5
                    }
                },

              y: {
    display: true,
    type: "linear",
                    title: {
                        display: true,
                        text: "SUMBU Y — TOTAL KEJADIAN BENCANA",
                        color: document.body.classList.contains("mode-gelap")
                            ? "#5EEAD4"
                            : "#167D8D",
                        font: {
                            size: 14,
                            weight: "bold"
                        },
                        padding: 12
                    },

                    ticks: {
                        color: warnaAngkaBubble,
                        font: {
                            size: 12,
                            weight: "bold"
                        }
                    },

                    grid: {
                        color: document.body.classList.contains("mode-gelap")
                            ? "rgba(255,255,255,0.22)"
                            : "rgba(35,70,90,0.22)",
                        lineWidth: 1.2
                    },

                    border: {
                        color: "#36B3B2",
                        width: 1.5
                    }
                }
            }
        }
    });
}

            console.log("Data berhasil dimuat:", hasil);
            console.log("Pemeriksaan koordinat:", hasil.map(item => ({
        nama: item.nama,
        latitude: item.latitude,
        longitude: item.longitude
    })));
        } catch (error) {
            console.error("Terjadi kesalahan:", error);
        }
    }

    // MENAMPILKAN INFORMASI WILAYAH PADA PETA

    // MENAMPILKAN INFORMASI DAN RINCIAN BENCANA
    function tampilkanInfoPeta(nama, total) {
        const info = document.getElementById("infoPeta");
        const namaWilayah = document.getElementById("namaWilayahPeta");
        const jumlahBencana = document.getElementById("jumlahBencanaPeta");
        const kategoriBencana = document.getElementById("kategoriBencanaPeta");
        const rincianBencana = document.getElementById("rincianBencanaPeta");

        if (!info || !namaWilayah || !jumlahBencana ||
            !kategoriBencana || !rincianBencana) {
            return;
        }

        const wilayah = window.dataWilayahPeta.find(
            item => item.nama === nama
        );

        if (!wilayah) return;

        let kategori = "";

        if (total >= 20) {
            kategori = "Tinggi";
        } else if (total >= 10) {
            kategori = "Sedang";
        } else {
            kategori = "Rendah";
        }

        namaWilayah.textContent = nama;
        jumlahBencana.textContent =
            "Jumlah kejadian bencana: " + total;
        kategoriBencana.textContent =
            "Kategori: " + kategori;

    const jenisAktif = window.jenisTerpilihPeta || "semua";

const rincianDitampilkan = jenisAktif === "semua"
    ? wilayah.rincian
    : wilayah.rincian.filter(item =>
        item.nama.trim().toUpperCase() ===
        jenisAktif.trim().toUpperCase()
    );

rincianBencana.innerHTML = `
    <h4>${jenisAktif === "semua"
        ? "Rincian 9 Jenis Bencana"
        : "Rincian Jenis Bencana"}</h4>

    ${rincianDitampilkan.map(item => `
        <div style="
            display:flex;
            justify-content:space-between;
            gap:10px;
            padding:8px 0;
            border-bottom:1px solid #eee;
        ">
            <span>${item.nama}</span>
            <strong>${item.jumlah}</strong>
        </div>
    `).join("")}
`;

        info.style.display = "block";
    }

    document.addEventListener("DOMContentLoaded", muatDataBencana);

    // MENAMPILKAN TOMBOL KEMBALI KE ATAS
    window.addEventListener("scroll", function () {
        const tombol = document.getElementById("tombolAtas");

        if (window.scrollY > 300) {
            tombol.style.display = "block";
        } else {
            tombol.style.display = "none";
        }
    });

    // MENAMPILKAN WAKTU AKSES WEBSITE
    function tampilkanWaktuAkses() {
        const elemen = document.getElementById("waktuAkses");

        if (!elemen) return;

        const sekarang = new Date();

        elemen.textContent = sekarang.toLocaleString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
    }

    tampilkanWaktuAkses();

    // FITUR MODE GELAP
    function ubahTema() {
        document.body.classList.toggle("mode-gelap");

        const tombol = document.getElementById("tombolTema");

        if (document.body.classList.contains("mode-gelap")) {
            tombol.textContent = "☀️ Mode Terang";
        } else {
            tombol.textContent = "🌙 Mode Gelap";
        }
        if (window.chartBubbleBencana) {
    const warnaAngka = document.body.classList.contains("mode-gelap")
        ? "#FFEA00"
        : "#101E2B";

    window.chartBubbleBencana.options.scales.x.ticks.color = warnaAngka;
    window.chartBubbleBencana.options.scales.y.ticks.color = warnaAngka;

    window.chartBubbleBencana.update();
}
    }
// FITUR HAMBURGER MENU MOBILE
const tombolHamburger = document.getElementById("hamburger");
const menuNavbar = document.querySelector(".navbar nav");

tombolHamburger.addEventListener("click", function () {
    menuNavbar.classList.toggle("menu-terbuka");

    const menuTerbuka = menuNavbar.classList.contains("menu-terbuka");

    tombolHamburger.textContent = menuTerbuka ? "✕" : "☰";
    tombolHamburger.setAttribute("aria-expanded", menuTerbuka);
}); 
