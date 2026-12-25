#pragma once

#include <string>
#include <unordered_map>

namespace CZ101::WasmInternal
{

using ParamHandler = void (*)(float rawVal);
const std::unordered_map<std::string, ParamHandler>& paramHandlers();

} // namespace CZ101::WasmInternal
