local ITEMS = { bread = 5, water = 3 }
local SHOP = vec3(25.7, -1347.3, 29.5)

local function isStaff(src)
    return IsPlayerAceAllowed(src, 'staff')
end

RegisterNetEvent('safe_shop:buy', function(item, count)
    local src = source
    local price = ITEMS[item]
    count = math.floor(tonumber(count) or 0)
    if not price or count < 1 or count > 20 then return end
    if #(GetEntityCoords(GetPlayerPed(src)) - SHOP) > 5.0 then return end
    local xPlayer = ESX.GetPlayerFromId(src)
    if xPlayer.getMoney() < price * count then return end
    xPlayer.removeMoney(price * count)
    exports.ox_inventory:AddItem(src, item, count)
end)

RegisterNetEvent('safe_shop:give', function(target, item, count)
    if not isStaff(source) then return end
    count = tonumber(count)
    if not count or count > 100 then return end
    exports.ox_inventory:AddItem(target, item, count)
end)

RegisterNetEvent('safe_shop:sell', function()
    local src = source
    if exports.ox_inventory:RemoveItem(src, 'gold', 1) then
        ESX.GetPlayerFromId(src).addMoney(250)
    end
end)

lib.callback.register('safe_shop:price', function(src, item)
    return ITEMS[item]
end)
