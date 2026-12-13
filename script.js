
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

        // PERBARUI PERINGKAT 5 WILAYAH
        const peringkatFilter = [...dataFilter]
            .filter(item => item.total > 0)
            .sort((a, b) => b.total - a.total)
            .slice(0, 5);

        const daftarFilter =
            document.getElementById("daftarPeringkat");

        if (daftarFilter) {
            daftarFilter.innerHTML = peringkatFilter.map((item, i) => `
                <li>
                    <strong>${i + 1}. ${item.nama}</strong>
                    - ${item.total} kejadian
                </li>
            `).join("");
        }

 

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
        tampilkanPeta(dataFilter);

    });
}
    // JALANKAN FILTER SAAT DASHBOARD PERTAMA KALI DIBUKA
    if (filterBencana) {
        filterBencana.dispatchEvent(new Event("change"));
    }
    tampilkanTabelWilayah();
}


// PERINGKAT 5 WILAYAH TERTINGGI BERDASARKAN FILTER
const peringkat = [...dataBerdasarkanFilter()]
    .filter(item => item.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

            const daftar = document.getElementById("daftarPeringkat");

            if (daftar) {
                daftar.innerHTML = peringkat.map((item, i) => `
                    <li>
                        <strong>${i + 1}. ${item.nama}</strong>
                        - ${item.total} kejadian
                    </li>
                `).join("");
            }

 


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
                backgroundColor: "#167D8D",
                borderRadius: 6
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
            color: "#36B3B2",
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
            color: "rgba(225, 234, 240, 0.12)"
        }
    },
    y: {
        beginAtZero: true,
        title: {
            display: true,
            text: "Total Kejadian Bencana",
            color: "#36B3B2",
            font: {
                size: 13,
                weight: "bold"
            }
        },
 ticks: {
    color: "#FFFFFF"
},
        grid: {
            color: "rgba(225, 234, 240, 0.12)"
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
                    "#167D8D", "#D5AD55", "#E07A5F",
                    "#81B29A", "#6D597A", "#F2CC8F",
                    "#3D5A80", "#98C1D9", "#9B5DE5"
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
    function tampilkanPeta(dataWilayah) {

        // MENYIMPAN DATA UNTUK INFORMASI POPUP
        window.dataWilayahPeta = dataWilayah;


        const wadah = document.getElementById("petaBencana");

        if (!wadah) return;

        const lokasi = dataWilayah.filter(item =>
            Number.isFinite(item.latitude) &&
            Number.isFinite(item.longitude) &&
            item.latitude !== 0 &&
            item.longitude !== 0
        );

        if (lokasi.length === 0) {
            wadah.innerHTML = "Koordinat wilayah tidak tersedia.";
            return;
        }

        const minLat = Math.min(...lokasi.map(x => x.latitude));
        const maxLat = Math.max(...lokasi.map(x => x.latitude));
        const minLon = Math.min(...lokasi.map(x => x.longitude));
        const maxLon = Math.max(...lokasi.map(x => x.longitude));

        const titik = lokasi.map(item => ({
            ...item,
            x: 40 + ((item.longitude - minLon) /
                (maxLon - minLon || 1)) * 620,
            y: 40 + ((maxLat - item.latitude) /
                (maxLat - minLat || 1)) * 300
        }));

        wadah.innerHTML = `
            <div class="peta-ilustrasi">
                <h3>PETA JAWA TIMUR</h3>
                <p>Persebaran Kebencanaan Tahun 2024</p>


<div class="statistik-peta">

    <div class="statistik-card total">
        <small>Total Wilayah</small>
        <h2>${dataWilayah.length}</h2>
    </div>

    <div class="statistik-card rendah">
        <small>Kategori Rendah</small>
        <h2>${dataWilayah.filter(x => x.total < 10).length}</h2>
    </div>

    <div class="statistik-card sedang">
        <small>Kategori Sedang</small>
        <h2>${dataWilayah.filter(x => x.total >= 10 && x.total < 20).length}</h2>
    </div>

    <div class="statistik-card tinggi">
        <small>Kategori Tinggi</small>
        <h2>${dataWilayah.filter(x => x.total >= 20).length}</h2>
    </div>

</div>


    <div id="infoPeta" style="
        display:none;
        background:white;
        border:2px solid #168aad;
        border-radius:10px;
        padding:15px;
        margin:15px 0;
        text-align:left;
    ">
        <button onclick="document.getElementById('infoPeta').style.display='none'"
                style="float:right;cursor:pointer;">
            Tutup ✕
        </button>

        <h3 id="namaWilayahPeta">Nama Wilayah</h3>
        <p id="jumlahBencanaPeta">Jumlah Bencana</p>
        <p id="kategoriBencanaPeta">Kategori</p>

    <div id="rincianBencanaPeta" style="
        margin-top:15px;
        padding-top:10px;
        border-top:1px solid #ddd;
    ">
        <h4>Rincian Jenis Bencana</h4>
    </div>

    </div>

                <svg viewBox="0 0 700 390"
                    style="width:100%;height:auto;background:#eaf5fa;border-radius:10px;">

                    <path d="M45 170 L95 145 L145 155 L195 130
                        L245 145 L295 120 L345 145 L395 125
                        L445 145 L495 125 L545 145 L595 130
                        L650 160 L635 195 L590 215 L545 220
                        L500 245 L450 250 L400 275 L350 280
                        L300 265 L250 285 L200 260 L150 275
                        L105 240 L65 230 Z"
                        fill="#cce8f3"
                        stroke="#168aad"
                        stroke-width="3"/>

                    ${titik.map(item => {
                        const warna = item.total >= 20
                            ? "#dc2626"
                            : item.total >= 10
                            ? "#f59e0b"
                            : "#168aad";

                    return `
        <g onclick="tampilkanInfoPeta('${item.nama}', ${item.total})"
    style="cursor:pointer">

        <circle
            cx="${item.x}"
            cy="${item.y}"
            r="7"
            fill="${warna}"
            stroke="white"
            stroke-width="2"
        />

       <text
    class="label-peta"
    x="${item.x + 10}"
    y="${item.y - 8}"
    font-size="11"
    font-weight="bold">
    ${item.nama}
</text>
        <title>${item.nama}: ${item.total} kejadian</title>
    </g>
    `;
                    }).join("")}
                </svg>

                <div class="legenda-peta">
                    <span><i style="background:#168aad"></i> Rendah</span>
                    <span><i style="background:#f59e0b"></i> Sedang</span>
                    <span><i style="background:#dc2626"></i> Tinggi</span>
                </div>

                <p class="info-koordinat">
                    ${lokasi.length} dari ${dataWilayah.length} wilayah memiliki koordinat valid.
                </p>
            </div>
        `;
    }
tampilkanPeta(dataBerdasarkanFilter());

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
        type: "linear",
        position: "bottom",
        beginAtZero: true,
        title: {
            display: true,
            text: "JUMLAH JENIS BENCANA",
            color: "#36B3B2",
            font: {
                size: 13,
                weight: "bold"
            }
        },
        ticks: {
    stepSize: 1,
    color: warnaAngkaBubble
},
        grid: {
            color: "rgba(225, 234, 240, 0.15)"
        }
    },
    y: {
        type: "linear",
        position: "left",
        beginAtZero: true,
        title: {
            display: true,
            text: "TOTAL KEJADIAN BENCANA",
            color: "#36B3B2",
            font: {
                size: 13,
                weight: "bold"
            }
        },
       ticks: {
    color: warnaAngkaBubble
},
        grid: {
            color: "rgba(225, 234, 240, 0.15)"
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
