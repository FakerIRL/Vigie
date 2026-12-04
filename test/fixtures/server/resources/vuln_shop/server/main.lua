RegisterNetEvent('vuln_shop:pay', function(amount)
    local xPlayer = ESX.GetPlayerFromId(source)
    xPlayer.addMoney(amount)
end)

RegisterNetEvent('vuln_shop:buy', function(item, count)
    local src = source
    count = tonumber(count)
    if count < 1 or count > 10 then return end
    exports.ox_inventory:AddItem(src, item, count)
end)

RegisterNetEvent('vuln_shop:reward', function()
    local xPlayer = ESX.GetPlayerFromId(source)
    xPlayer.addAccountMoney('bank', 1000)
end)

RegisterNetEvent('vuln_shop:kick', function(target)
    DropPlayer(target, 'Au revoir')
end)

RegisterNetEvent('vuln_shop:delete', function(netId)
    local entity = NetworkGetEntityFromNetworkId(netId)
    DeleteEntity(entity)
end)

RegisterNetEvent('vuln_shop:run', function(cmd)
    ExecuteCommand(cmd)
end)

RegisterNetEvent('vuln_shop:search', function(name)
    MySQL.query.await('SELECT * FROM users WHERE name = "' .. name .. '"')
end)

RegisterNetEvent('vuln_shop:eval', function(code)
    load(code)()
end)

RegisterNetEvent('vuln_shop:later', function()
    Wait(1000)
    local xPlayer = ESX.GetPlayerFromId(source)
end)

RegisterNetEvent('esx:playerLoaded', function(playerId, xPlayer)
    xPlayer.addMoney(5000)
end)

RegisterNetEvent('vuln_shop:internal', function()
end)

RegisterNetEvent('vuln_shop:steal', function(target, amount)
    local xTarget = ESX.GetPlayerFromId(target)
    xTarget.removeMoney(amount)
end)

AddEventHandler('vuln_shop:tick', function()
    TriggerEvent('vuln_shop:internal')
end)
