const { Farm } = require('../database/mongodb');
const { updateBalance } = require('./economy');

// Danh sách hạt giống
const SEEDS = {
    carrot:        { name: '🥕 Cà Rốt',           type: 'vegetable', price: 100,  baseSell: 250,  growTime: 30 * 60 * 1000, minKg: 8,  maxKg: 15 },
    potato:        { name: '🥔 Khoai Tây',         type: 'vegetable', price: 200,  baseSell: 450,  growTime: 50 * 60 * 1000, minKg: 10, maxKg: 20 },
    tomato:        { name: '🍅 Cà Chua',           type: 'vegetable', price: 150,  baseSell: 400,  growTime: 35 * 60 * 1000, minKg: 6,  maxKg: 12 },
    corn:          { name: '🌽 Ngô',               type: 'vegetable', price: 180,  baseSell: 500,  growTime: 40 * 60 * 1000, minKg: 12, maxKg: 18 },
    wheat:         { name: '🌾 Lúa Mì',            type: 'grain',     price: 80,   baseSell: 200,  growTime: 20 * 60 * 1000, minKg: 20, maxKg: 40 },
    strawberry:    { name: '🍓 Dâu Tây',           type: 'fruit',     price: 300,  baseSell: 650,  growTime: 60 * 60 * 1000, minKg: 5,  maxKg: 10 },
    pumpkin:       { name: '🎃 Bí Ngô',            type: 'fruit',     price: 400,  baseSell: 900,  growTime: 90 * 60 * 1000, minKg: 15, maxKg: 30 },
    watermelon:    { name: '🍉 Dưa Hấu',           type: 'fruit',     price: 350,  baseSell: 800,  growTime: 75 * 60 * 1000, minKg: 20, maxKg: 35 },
    rose:          { name: '🌹 Hoa Hồng',          type: 'flower',    price: 250,  baseSell: 600,  growTime: 45 * 60 * 1000, minKg: 1,  maxKg: 3  },
    sunflower:     { name: '🌻 Hoa Hướng Dương',   type: 'flower',    price: 200,  baseSell: 500,  growTime: 40 * 60 * 1000, minKg: 2,  maxKg: 5  },
    tulip:         { name: '🌷 Tulip',             type: 'flower',    price: 220,  baseSell: 550,  growTime: 35 * 60 * 1000, minKg: 1,  maxKg: 3  },
    lotus:         { name: '🪷 Hoa Sen',            type: 'flower',    price: 280,  baseSell: 700,  growTime: 55 * 60 * 1000, minKg: 1,  maxKg: 2  },
    lavender:      { name: '💜 Oải Hương',          type: 'flower',    price: 180,  baseSell: 450,  growTime: 30 * 60 * 1000, minKg: 2,  maxKg: 4  },
    cherryblossom: { name: '🌸 Hoa Anh Đào',       type: 'flower',    price: 350,  baseSell: 800,  growTime: 70 * 60 * 1000, minKg: 1,  maxKg: 2  }
};

const ALL_MUTATIONS = {
    silver:    { name: 'Bạc',       emoji: '✨', multiplier: 2,   chance: 0.30, type: 'default' },
    gold:      { name: 'Vàng',      emoji: '👑', multiplier: 3,   chance: 0.10, type: 'default' },
    rainbow:   { name: 'Cầu Vồng', emoji: '🌈', multiplier: 5,   chance: 0.05, type: 'default' },
    frozen:    { name: 'Đóng Băng',emoji: '❄️', multiplier: 4,   chance: 0,    type: 'weather' },
    moonlight: { name: 'Ánh Trăng',emoji: '🌙', multiplier: 6,   chance: 0,    type: 'weather' },
    rainy:     { name: 'Ẩm Ướt',  emoji: '💧', multiplier: 1.5, chance: 0,    type: 'weather' }
};

// Alias để các file command import đúng tên
const DEFAULT_MUTATIONS = ALL_MUTATIONS;
const WEATHER_MUTATIONS  = ALL_MUTATIONS;
const MUTATIONS          = ALL_MUTATIONS;

const WEATHERS = {
    clear:     { name: '☀️ Nắng',      emoji: '☀️', chance: 0.40, bonus: {} },
    rainy:     { name: '🌧️ Mưa',      emoji: '🌧️',chance: 0.18, bonus: { rainy: 0.30 } },
    stormy:    { name: '⛈️ Sấm Sét',  emoji: '⛈️',chance: 0.05, bonus: { gold: 0.10, rainy: 0.20 } },
    cloudy:    { name: '☁️ Nhiều Mây',emoji: '☁️', chance: 0.10, bonus: {} },
    windy:     { name: '💨 Gió Mạnh', emoji: '💨', chance: 0.08, bonus: { silver: 0.10 } },
    frozen:    { name: '❄️ Đóng Băng',emoji: '❄️', chance: 0.07, bonus: { frozen: 0.25 } },
    foggy:     { name: '🌫️ Sương Mù', emoji: '🌫️',chance: 0.05, bonus: { frozen: 0.10, rainy: 0.15 } },
    moonlight: { name: '🌙 Đêm Trăng',emoji: '🌙', chance: 0.07, bonus: { moonlight: 0.20 } },
    bloodmoon: { name: '🌕 Trăng Máu',emoji: '🌕', chance: 0.03, bonus: { moonlight: 0.35, rainbow: 0.05 } }
};

const SHOP_PRICES = {
    slot: 10000,
    watering_can: 100
};

// ==================== HELPER ====================
function getRandomWeather() {
    const rand = Math.random();
    let cumulative = 0;
    for (const [key, weather] of Object.entries(WEATHERS)) {
        cumulative += weather.chance;
        if (rand < cumulative) return key;
    }
    return 'clear';
}

function generateCropName(baseName, mutations) {
    if (!mutations || mutations.length === 0) return baseName;
    const mutationNames = mutations.map(m => ALL_MUTATIONS[m]?.name || m);
    const sortedNames = mutationNames.sort((a, b) => {
        const order = ['Cầu Vồng', 'Ánh Trăng', 'Đóng Băng', 'Vàng', 'Bạc', 'Ẩm Ướt'];
        return order.indexOf(a) - order.indexOf(b);
    });
    return `${sortedNames.join(' ')} ${baseName}`;
}

function formatTime(ms) {
    if (ms <= 0) return 'Sẵn sàng!';
    const hours   = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);
    if (hours > 0)   return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
}

// ==================== MongoDB helpers ====================
// Đọc farm từ MongoDB, chuyển Map -> object thường để dùng như JSON cũ
async function readFarmDoc(userId) {
    let doc = await Farm.findOne({ userId });
    if (!doc) {
        doc = await Farm.create({
            userId,
            slots: 3, maxSlots: 3,
            inventory: { seeds: new Map(), watering_cans: 0 },
            plots: new Map(),
            weather: 'clear', weatherUntil: null
        });
    }
    return doc;
}

// Chuyển Mongoose doc -> plain object (Map -> {})
function docToPlain(doc) {
    const obj = doc.toObject ? doc.toObject() : { ...doc };

    // plots: Map -> plain object với key string
    const plots = {};
    if (obj.plots instanceof Map) {
        for (const [k, v] of obj.plots) plots[k] = v;
    } else if (obj.plots) {
        for (const [k, v] of Object.entries(obj.plots)) plots[k] = v;
    }
    obj.plots = plots;

    // inventory.seeds: Map -> plain object
    const seeds = {};
    if (obj.inventory?.seeds instanceof Map) {
        for (const [k, v] of obj.inventory.seeds) seeds[k] = v;
    } else if (obj.inventory?.seeds) {
        for (const [k, v] of Object.entries(obj.inventory.seeds)) seeds[k] = v;
    }
    if (obj.inventory) obj.inventory.seeds = seeds;

    return obj;
}

// Lưu plain object -> MongoDB
async function saveFarm(userId, plainFarm) {
    // Chuyển plots object -> Map
    const plotsMap = new Map();
    for (const [k, v] of Object.entries(plainFarm.plots || {})) plotsMap.set(k, v);

    // Chuyển seeds object -> Map
    const seedsMap = new Map();
    for (const [k, v] of Object.entries(plainFarm.inventory?.seeds || {})) seedsMap.set(k, v);

    await Farm.findOneAndUpdate(
        { userId },
        {
            $set: {
                slots:        plainFarm.slots,
                maxSlots:     plainFarm.maxSlots,
                weather:      plainFarm.weather,
                weatherUntil: plainFarm.weatherUntil,
                plots:        plotsMap,
                'inventory.seeds':         seedsMap,
                'inventory.watering_cans': plainFarm.inventory?.watering_cans ?? 0
            }
        },
        { upsert: true }
    );
}

// ==================== CORE ====================
async function getFarm(userId) {
    const doc  = await readFarmDoc(userId);
    const farm = docToPlain(doc);
    const now  = Date.now();

    // Migrate plot "0" -> "1"
    if (farm.plots['0'] && !farm.plots['1']) {
        farm.plots['1'] = farm.plots['0'];
        delete farm.plots['0'];
    } else if (farm.plots['0']) {
        delete farm.plots['0'];
    }

    // Cập nhật thời tiết
    if (!farm.weatherUntil || now > farm.weatherUntil) {
        farm.weather      = getRandomWeather();
        farm.weatherUntil = now + 30 * 60 * 1000;
    }

    let updated = false;
    for (let i = 1; i <= farm.slots; i++) {
        const plot = farm.plots[i];
        if (!plot || !plot.plantedAt || plot.harvested) continue;

        const seed = SEEDS[plot.seed];
        if (!seed) continue;

        let growTime = seed.growTime;
        if (plot.watered) growTime *= 0.8;

        const elapsed = now - plot.plantedAt;
        plot.growPercent = Math.min((elapsed / growTime) * 100, 100);

        if (plot.growPercent >= 100 && !plot.ready) {
            plot.ready = true;
            plot.kg    = Math.floor(Math.random() * (seed.maxKg - seed.minKg + 1)) + seed.minKg;

            plot.mutations = [];
            const weather  = WEATHERS[farm.weather];
            for (const [key, mut] of Object.entries(ALL_MUTATIONS)) {
                let chance = mut.chance;
                if (weather?.bonus?.[key]) chance += weather.bonus[key];
                if (Math.random() < chance) plot.mutations.push(key);
            }

            plot.displayName = generateCropName(seed.name, plot.mutations);
            updated = true;
        }
    }

    await saveFarm(userId, farm);
    return farm;
}

async function addSeedToInventory(userId, seedId, quantity) {
    const farm = await getFarm(userId);
    if (!farm.inventory.seeds) farm.inventory.seeds = {};
    farm.inventory.seeds[seedId] = (farm.inventory.seeds[seedId] || 0) + quantity;
    await saveFarm(userId, farm);
    return { success: true };
}

async function buySlot(userId) {
    const farm    = await getFarm(userId);
    farm.slots    = farm.slots + 1;
    farm.maxSlots = farm.slots;
    await saveFarm(userId, farm);
    return { success: true, newSlots: farm.slots, cost: SHOP_PRICES.slot };
}

async function buyWateringCan(userId, quantity) {
    const farm = await getFarm(userId);
    farm.inventory.watering_cans = (farm.inventory.watering_cans || 0) + quantity;
    await saveFarm(userId, farm);
    return { success: true, quantity, cost: SHOP_PRICES.watering_can * quantity };
}

async function plantSeed(userId, slot, seedId) {
    if (slot === 'all') {
        const farm    = await getFarm(userId);
        const results = [];
        for (let i = 1; i <= farm.slots; i++) {
            results.push(await plantSingle(userId, i, seedId));
        }
        return { success: true, all: true, results };
    }

    const slotNum = parseInt(slot);
    if (isNaN(slotNum) || slotNum < 1) {
        return { success: false, message: 'Slot không hợp lệ! Slot bắt đầu từ **1** (không phải 0).' };
    }
    return plantSingle(userId, slotNum, seedId);
}

async function plantSingle(userId, slot, seedId) {
    const seed = SEEDS[seedId];
    if (!seed) return { success: false, slot, message: `Hạt giống ${seedId} không tồn tại!` };

    const farm = await getFarm(userId);

    if (slot < 1 || slot > farm.slots)
        return { success: false, slot, message: `Slot ${slot} không tồn tại! Bạn có ${farm.slots} ô đất (ô 1 đến ô ${farm.slots}).` };

    if (farm.plots[slot] && !farm.plots[slot].harvested)
        return { success: false, slot, message: `Ô ${slot} đã có cây đang trồng!` };

    const seedCount = farm.inventory.seeds?.[seedId] || 0;
    if (seedCount < 1)
        return { success: false, slot, message: `Bạn không có hạt giống ${seed.name}!` };

    farm.inventory.seeds[seedId]--;
    if (farm.inventory.seeds[seedId] <= 0) delete farm.inventory.seeds[seedId];

    farm.plots[slot] = {
        seed: seedId, plantedAt: Date.now(),
        watered: false, harvested: false, ready: false, growPercent: 0
    };

    await saveFarm(userId, farm);
    return { success: true, slot, seed: seed.name };
}

async function waterPlant(userId, slot) {
    if (slot === 'all') {
        const farm    = await getFarm(userId);
        const results = [];
        let cansUsed  = 0;

        for (let i = 1; i <= farm.slots; i++) {
            const plot = farm.plots[i];
            if (plot && !plot.harvested && !plot.watered && plot.plantedAt) cansUsed++;
        }

        if ((farm.inventory.watering_cans || 0) < cansUsed)
            return { success: false, message: `Bạn cần ${cansUsed} bình tưới nhưng chỉ có ${farm.inventory.watering_cans || 0} bình!` };

        for (let i = 1; i <= farm.slots; i++) {
            const plot = farm.plots[i];
            if (plot && !plot.harvested && !plot.watered && plot.plantedAt) {
                farm.plots[i].watered = true;
                results.push({ success: true, slot: i });
            } else {
                results.push({ success: false, slot: i, message: 'Không thể tưới' });
            }
        }

        farm.inventory.watering_cans -= cansUsed;
        await saveFarm(userId, farm);
        return { success: true, all: true, results, cansUsed };
    }

    const slotNum = parseInt(slot);
    if (isNaN(slotNum) || slotNum < 1)
        return { success: false, message: 'Slot không hợp lệ! Slot bắt đầu từ **1**.' };

    const farm = await getFarm(userId);

    if (slotNum < 1 || slotNum > farm.slots)
        return { success: false, message: `Slot ${slotNum} không tồn tại!` };

    const plot = farm.plots[slotNum];
    if (!plot || plot.harvested)
        return { success: false, message: `Ô ${slotNum} không có cây đang trồng!` };
    if (plot.watered)
        return { success: false, message: `Ô ${slotNum} đã được tưới rồi!` };
    if ((farm.inventory.watering_cans || 0) < 1)
        return { success: false, message: 'Bạn không có bình tưới!' };

    farm.plots[slotNum].watered = true;
    farm.inventory.watering_cans--;
    await saveFarm(userId, farm);
    return { success: true, slot: slotNum };
}

async function harvestPlant(userId, slot) {
    if (slot === 'all') {
        const farm      = await getFarm(userId);
        let totalValue  = 0;
        const harvested = [];

        for (let i = 1; i <= farm.slots; i++) {
            const result = await harvestSingle(userId, i);
            if (result.success) {
                harvested.push(result);
                totalValue += result.finalValue || 0;
            }
        }

        if (totalValue > 0) await updateBalance(userId, totalValue);
        return { success: true, all: true, harvested, totalValue };
    }

    const slotNum = parseInt(slot);
    if (isNaN(slotNum) || slotNum < 1)
        return { success: false, message: 'Slot không hợp lệ! Slot bắt đầu từ **1**.' };

    const result = await harvestSingle(userId, slotNum);
    if (result.success) await updateBalance(userId, result.finalValue);
    return result;
}

async function harvestSingle(userId, slot) {
    const farm = await getFarm(userId);

    if (slot < 1 || slot > farm.slots)
        return { success: false, message: `Slot ${slot} không tồn tại!` };

    const plot = farm.plots[slot];
    if (!plot || plot.harvested)
        return { success: false, message: `Ô ${slot} không có cây để thu hoạch!` };
    if (!plot.ready)
        return { success: false, message: `Ô ${slot} chưa sẵn sàng! (${plot.growPercent?.toFixed(1) || 0}%)` };

    const seed       = SEEDS[plot.seed];
    let multiplier   = 1;

    if (plot.mutations) {
        plot.mutations.forEach(mut => {
            const mutation = ALL_MUTATIONS[mut];
            if (mutation) multiplier *= mutation.multiplier;
        });
    }

    const baseValue  = Math.floor(seed.baseSell * (plot.kg / 10));
    const finalValue = Math.floor(baseValue * multiplier);

    farm.plots[slot].harvested = true;
    await saveFarm(userId, farm);

    return {
        success: true, slot,
        seed:        seed.name,
        displayName: plot.displayName || seed.name,
        kg:          plot.kg,
        mutations:   plot.mutations || [],
        multiplier,  baseValue, finalValue
    };
}

module.exports = {
    SEEDS, MUTATIONS, DEFAULT_MUTATIONS, WEATHER_MUTATIONS,
    WEATHERS, SHOP_PRICES,
    getFarm, addSeedToInventory, buySlot, buyWateringCan,
    plantSeed, waterPlant, harvestPlant,
    formatTime, generateCropName
};
